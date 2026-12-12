package kr.twinfang.seoulit.operator;

import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import kr.twinfang.seoulit.common.ErrorCode;
import kr.twinfang.seoulit.common.SeoulitException;
import kr.twinfang.seoulit.operator.TodoResolutionResponses.ResolutionEntry;
import kr.twinfang.seoulit.operator.TodoResolutionResponses.ResolutionHistoryResponse;
import kr.twinfang.seoulit.operator.TodoResolutionResponses.ResolveRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 할 일 처리: 등록(검증 > 중복 확인 > 저장), 되돌리기, 처리 내역 조회, 목록에서 처리 중인 항목 제외
 * 같은 장소·같은 목록은 처리 중인 기록이 하나만 (되돌린 뒤 다시 처리 가능)
 */
@Service
@RequiredArgsConstructor
public class OperatorTodoResolutionService {

    private static final int MAXIMUM_PLACE_KEY_LENGTH = 200;
    private static final int MAXIMUM_DISPLAY_NAME_LENGTH = 100;
    private static final int MAXIMUM_REASON_LENGTH = 300;

    private final OperatorTodoResolutionRepository operatorTodoResolutionRepository;

    @Transactional
    public ResolutionEntry resolve(ResolveRequest request) {
        // 요청 검증 (장소 키, 목록 종류, 처리 종류, 사유)
        String placeKey = requireText(request.placeKey(), "placeKey", MAXIMUM_PLACE_KEY_LENGTH);
        String reason = requireText(request.reason(), "reason", MAXIMUM_REASON_LENGTH);
        TodoListKind listKind = TodoListKind.fromCode(request.listKind())
                .orElseThrow(() -> invalid("listKind must be newContent, verify, translate or outdated."));
        TodoResolutionType resolutionType = TodoResolutionType.fromCode(request.resolutionType())
                .orElseThrow(() -> invalid("resolutionType must be done, falsePositive or exception."));
        String displayName = request.displayName() == null || request.displayName().isBlank()
                ? placeKey
                : truncate(request.displayName().trim(), MAXIMUM_DISPLAY_NAME_LENGTH);

        // 중복 확인 (이미 처리 중이면 거부)
        if (operatorTodoResolutionRepository.existsByPlaceKeyAndListKindAndRevertedAtIsNull(placeKey, listKind)) {
            throw new SeoulitException(ErrorCode.INVALID_INPUT, "The item is already resolved.");
        }
        return ResolutionEntry.from(operatorTodoResolutionRepository.save(
                OperatorTodoResolution.create(placeKey, displayName, listKind, resolutionType, reason)));
    }

    @Transactional
    public ResolutionEntry revert(long resolutionId) {
        OperatorTodoResolution resolution = operatorTodoResolutionRepository.findById(resolutionId)
                .orElseThrow(() -> new SeoulitException(ErrorCode.NOT_FOUND, "The resolution was not found."));
        if (resolution.isReverted()) {
            throw invalid("The resolution is already reverted.");
        }
        resolution.revert();
        return ResolutionEntry.from(resolution);
    }

    @Transactional(readOnly = true)
    public ResolutionHistoryResponse findHistory() {
        return new ResolutionHistoryResponse(operatorTodoResolutionRepository
                .findAllByOrderByResolvedAtDescIdDesc().stream().map(ResolutionEntry::from).toList());
    }

    /** 처리 중인 장소 키: 목록 종류별 (같은 장소 키라도 다른 목록에 있는 것은 그대로 두려고 종류별로 나눔) */
    @Transactional(readOnly = true)
    public Map<TodoListKind, Set<String>> findResolvedPlaceKeysByListKind() {
        return operatorTodoResolutionRepository.findByRevertedAtIsNull().stream()
                .collect(Collectors.groupingBy(
                        OperatorTodoResolution::getListKind,
                        Collectors.mapping(OperatorTodoResolution::getPlaceKey, Collectors.toSet())));
    }

    private static String requireText(String value, String fieldName, int maximumLength) {
        if (value == null || value.isBlank() || value.trim().length() > maximumLength) {
            throw invalid(fieldName + " must be 1 to " + maximumLength + " characters.");
        }
        return value.trim();
    }

    private static String truncate(String value, int maximumLength) {
        return value.length() <= maximumLength ? value : value.substring(0, maximumLength);
    }

    private static SeoulitException invalid(String message) {
        return new SeoulitException(ErrorCode.INVALID_INPUT, message);
    }
}
