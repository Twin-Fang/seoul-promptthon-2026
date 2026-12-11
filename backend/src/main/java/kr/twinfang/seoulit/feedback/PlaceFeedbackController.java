package kr.twinfang.seoulit.feedback;

import kr.twinfang.seoulit.common.ClientKeyResolver;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * 결과 의견 API: "이 결과가 맞나요?" (맞아요 / 달라요)
 */
@RestController
@RequiredArgsConstructor
public class PlaceFeedbackController {

    private final PlaceFeedbackService placeFeedbackService;
    private final PlaceFeedbackRateLimiter placeFeedbackRateLimiter;

    @PostMapping("/api/analyses/shared/{shareId}/places/{placeMentionId}/feedback")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveFeedback(@PathVariable String shareId, @PathVariable Long placeMentionId,
            @RequestBody FeedbackRequest feedbackRequest, HttpServletRequest request) {
        placeFeedbackRateLimiter.checkRequestAllowed(request);
        placeFeedbackService.save(
                shareId, placeMentionId, feedbackRequest.isCorrect(), ClientKeyResolver.toClientKey(request));
    }

    public record FeedbackRequest(Boolean isCorrect) {
    }
}
