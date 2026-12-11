package kr.twinfang.seoulit.seoulcard;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Stream;
import kr.twinfang.seoulit.analysis.AnalysisResultStore;
import kr.twinfang.seoulit.calllog.CallTrace;
import kr.twinfang.seoulit.common.SeoulTime;
import kr.twinfang.seoulit.common.SingleFlight;
import kr.twinfang.seoulit.seoulcard.SeoulCardProperties.CardName;
import kr.twinfang.seoulit.visitseoul.VisitSeoulLanguages;
import kr.twinfang.seoulit.visitseoul.VisitSeoulMcpClient;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * 서울 소식 카드: 설정한 이름을 데이터 서버에서 동시에 찾아 카드로 만듦 (행사 먼저, 설정 순서)
 * 결과는 언어별로 보관: 모두 성공 1시간, 일부 조회 실패 5분, 카드 없음·전부 실패 30초 (데이터 서버 호출 절약)
 */
@Slf4j
@Service
public class SeoulCardService {

    private static final Duration FULL_SUCCESS_TIME_TO_LIVE = Duration.ofHours(1);
    private static final Duration PARTIAL_FAILURE_TIME_TO_LIVE = Duration.ofMinutes(5);
    private static final Duration EMPTY_TIME_TO_LIVE = Duration.ofSeconds(30);
    private static final List<String> EVENT_CATEGORIES = List.of("event");
    private static final List<String> ATTRACTION_CATEGORIES = List.of("attraction");

    // 이름 1건의 조회 요청 (행사는 오늘 열리는 것만, 한국어로 찾음)
    private record CardRequest(
            SeoulCardType type, String searchName, String displayName, List<String> categories, LocalDate onDate,
            String language) {
    }

    // card가 null이면 맞는 결과 없음, isFailed면 조회 실패
    private record CardLookup(SeoulCard card, boolean isFailed) {
    }

    private record CachedCards(List<SeoulCard> cards, Instant expiresAt) {
    }

    private final VisitSeoulMcpClient visitSeoulMcpClient;
    private final AnalysisResultStore analysisResultStore;
    private final SeoulCardProperties seoulCardProperties;
    private final Clock clock;
    private final Map<String, CachedCards> cachedCardsByLanguage = new ConcurrentHashMap<>();
    // 같은 언어 동시 요청은 데이터 서버 조회 1회로 합침
    private final SingleFlight<List<SeoulCard>> singleFlight = new SingleFlight<>();

    @Autowired
    public SeoulCardService(
            VisitSeoulMcpClient visitSeoulMcpClient,
            AnalysisResultStore analysisResultStore,
            SeoulCardProperties seoulCardProperties) {
        this(visitSeoulMcpClient, analysisResultStore, seoulCardProperties, Clock.systemUTC());
    }

    SeoulCardService(
            VisitSeoulMcpClient visitSeoulMcpClient,
            AnalysisResultStore analysisResultStore,
            SeoulCardProperties seoulCardProperties,
            Clock clock) {
        this.visitSeoulMcpClient = visitSeoulMcpClient;
        this.analysisResultStore = analysisResultStore;
        this.seoulCardProperties = seoulCardProperties;
        this.clock = clock;
    }

    /**
     * 화면 언어의 서울 소식 카드, 행사가 앞 (찾지 못하면 빈 목록)
     * 카드 이름은 한국어·영어 이름으로 찾으므로 한국어 이외 언어는 모두 영어판으로 조회
     */
    public List<SeoulCard> findCards(String uiLanguage) {
        String language = VisitSeoulLanguages.KOREAN.equals(VisitSeoulLanguages.toDataServerLanguage(uiLanguage))
                ? VisitSeoulLanguages.KOREAN
                : VisitSeoulLanguages.ENGLISH;
        List<SeoulCard> cachedCards = findCachedCards(language);
        if (cachedCards != null) {
            return cachedCards;
        }
        return singleFlight.run(language, () -> lookUpAndCache(language), sharedCards -> sharedCards);
    }

    private List<SeoulCard> findCachedCards(String language) {
        CachedCards cachedCards = cachedCardsByLanguage.get(language);
        return cachedCards != null && clock.instant().isBefore(cachedCards.expiresAt()) ? cachedCards.cards() : null;
    }

    private List<SeoulCard> lookUpAndCache(String language) {
        // 앞선 조회가 막 끝났다면 그 결과를 씀
        List<SeoulCard> cachedCards = findCachedCards(language);
        if (cachedCards != null) {
            return cachedCards;
        }
        CallTrace callTrace = new CallTrace();
        try {
            List<CardLookup> lookups = lookUpConcurrently(createRequests(language), callTrace);
            List<SeoulCard> cards = lookups.stream()
                    .map(CardLookup::card)
                    .filter(Objects::nonNull)
                    .toList();
            boolean hasFailure = lookups.stream().anyMatch(CardLookup::isFailed);
            cachedCardsByLanguage.put(
                    language, new CachedCards(cards, clock.instant().plus(findTimeToLive(cards, hasFailure))));
            return cards;
        } finally {
            // 호출 기록 저장 (성공·실패 공통)
            analysisResultStore.saveCallsWithoutAnalysis(callTrace);
        }
    }

    private static Duration findTimeToLive(List<SeoulCard> cards, boolean hasFailure) {
        if (cards.isEmpty()) {
            return EMPTY_TIME_TO_LIVE;
        }
        return hasFailure ? PARTIAL_FAILURE_TIME_TO_LIVE : FULL_SUCCESS_TIME_TO_LIVE;
    }

    // 행사 먼저, 설정 순서. 행사는 화면 언어와 상관없이 한국어로 찾음 (행사 데이터는 한국어판이 가장 정확함)
    private List<CardRequest> createRequests(String language) {
        boolean isKorean = VisitSeoulLanguages.KOREAN.equals(language);
        LocalDate today = LocalDate.ofInstant(clock.instant(), SeoulTime.ZONE_ID);
        return Stream.concat(
                seoulCardProperties.events().stream().map(cardName -> new CardRequest(
                        SeoulCardType.EVENT, cardName.name(), pickDisplayName(cardName, isKorean), EVENT_CATEGORIES,
                        today, VisitSeoulLanguages.KOREAN)),
                seoulCardProperties.attractions().stream().map(cardName -> new CardRequest(
                        SeoulCardType.ATTRACTION, pickDisplayName(cardName, isKorean),
                        pickDisplayName(cardName, isKorean), ATTRACTION_CATEGORIES, null, language)))
                .toList();
    }

    private static String pickDisplayName(CardName cardName, boolean isKorean) {
        return isKorean ? cardName.name() : cardName.nameEn();
    }

    // 가상 스레드로 동시에 조회, 결과 순서는 요청 순서
    private List<CardLookup> lookUpConcurrently(List<CardRequest> requests, CallTrace callTrace) {
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<CompletableFuture<CardLookup>> futures = requests.stream()
                    .map(request -> CompletableFuture.supplyAsync(() -> lookUp(request, callTrace), executor))
                    .toList();
            return futures.stream().map(CompletableFuture::join).toList();
        }
    }

    // 예상 못 한 예외도 조회 실패로 봄 (한 건 때문에 전체 응답이 실패하지 않게)
    private CardLookup lookUp(CardRequest request, CallTrace callTrace) {
        try {
            return lookUpName(request, callTrace);
        } catch (RuntimeException exception) {
            log.warn("[seoul card] failed : lookup ({})", exception.getClass().getSimpleName());
            return new CardLookup(null, true);
        }
    }

    private CardLookup lookUpName(CardRequest request, CallTrace callTrace) {
        Optional<JsonNode> searchResult = visitSeoulMcpClient.searchPlacesByName(
                request.searchName(), request.categories(), request.onDate(), request.language(), callTrace);
        if (searchResult.isEmpty()) {
            return new CardLookup(null, true);
        }
        SeoulCard card = SeoulCardMatcher.pickMatch(searchResult.get(), request.searchName())
                .map(item -> SeoulCardMatcher.toCard(item, request.type(), request.displayName()))
                .orElse(null);
        return new CardLookup(card, false);
    }
}
