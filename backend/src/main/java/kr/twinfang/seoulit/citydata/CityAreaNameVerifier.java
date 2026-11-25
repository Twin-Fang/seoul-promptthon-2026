package kr.twinfang.seoulit.citydata;

import java.util.List;
import kr.twinfang.seoulit.calllog.CallLogRecorder;
import kr.twinfang.seoulit.calllog.CallTrace;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * 기동 시 지역명 확인: 키가 있으면 목록의 지역명을 한 번씩 조회, 응답이 없는 이름은 경고 로그
 * 기동을 막지 않도록 별도 스레드에서 실행
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CityAreaNameVerifier {

    private static final String VERIFIER_THREAD_NAME = "city-area-name-verifier";

    private final CityAreaCatalog cityAreaCatalog;
    private final CityDataClient cityDataClient;
    private final CallLogRecorder callLogRecorder;

    @EventListener(ApplicationReadyEvent.class)
    public void verifyAreaNamesOnStartup() {
        if (!cityDataClient.isConfigured()) {
            log.info("[citydata] skipped : area name check (SEOUL_OPENAPI_KEY is not configured)");
            return;
        }
        Thread verifierThread = new Thread(this::verifyAreaNames, VERIFIER_THREAD_NAME);
        verifierThread.setDaemon(true);
        verifierThread.start();
    }

    private void verifyAreaNames() {
        CallTrace callTrace = new CallTrace();
        List<String> unknownAreaNames = cityAreaCatalog.findAll().stream()
                .map(CityArea::areaName)
                .filter(areaName -> cityDataClient.fetchAreaSnapshot(areaName, callTrace).isEmpty())
                .toList();
        callLogRecorder.saveTrace(callTrace, null);
        if (unknownAreaNames.isEmpty()) {
            log.info("[citydata] verified : all {} area names", cityAreaCatalog.findAll().size());
        } else {
            log.warn("[citydata] area names without response : {}", unknownAreaNames);
        }
    }
}
