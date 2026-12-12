package kr.twinfang.seoulit.operator;

import java.time.Instant;
import java.util.List;

/**
 * 할 일 처리 API 요청·응답: 처리 등록 요청, 처리 내역 1건, 처리 내역 목록
 */
public final class TodoResolutionResponses {

    private TodoResolutionResponses() {
    }

    /** listKind: newContent·verify·translate·outdated, resolutionType: done·falsePositive·exception */
    public record ResolveRequest(
            String placeKey, String displayName, String listKind, String resolutionType, String reason) {
    }

    public record ResolutionEntry(
            long id,
            String placeKey,
            String displayName,
            String listKind,
            String resolutionType,
            String reason,
            Instant resolvedAt,
            boolean isReverted,
            Instant revertedAt) {

        static ResolutionEntry from(OperatorTodoResolution resolution) {
            return new ResolutionEntry(
                    resolution.getId(),
                    resolution.getPlaceKey(),
                    resolution.getDisplayName(),
                    resolution.getListKind().code(),
                    resolution.getResolutionType().code(),
                    resolution.getReason(),
                    resolution.getResolvedAt(),
                    resolution.isReverted(),
                    resolution.getRevertedAt());
        }
    }

    public record ResolutionHistoryResponse(List<ResolutionEntry> resolutions) {
    }
}
