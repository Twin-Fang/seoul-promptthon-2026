package kr.twinfang.seoulit.operator;

import java.util.Arrays;
import java.util.Optional;

/**
 * 할 일 처리 종류 3개: 완료(DONE), 오탐(FALSE_POSITIVE, 잘못 잡힌 항목), 예외(EXCEPTION, 하지 않기로 한 항목)
 */
public enum TodoResolutionType {
    DONE("done"),
    FALSE_POSITIVE("falsePositive"),
    EXCEPTION("exception");

    private final String code;

    TodoResolutionType(String code) {
        this.code = code;
    }

    public String code() {
        return code;
    }

    /** 화면 코드 > 처리 종류 (모르는 코드는 빈 값) */
    public static Optional<TodoResolutionType> fromCode(String code) {
        return Arrays.stream(values()).filter(type -> type.code.equals(code)).findFirst();
    }
}
