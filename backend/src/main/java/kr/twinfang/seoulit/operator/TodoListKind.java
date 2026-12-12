package kr.twinfang.seoulit.operator;

import java.util.Arrays;
import java.util.Optional;

/**
 * 할 일 목록 4종: 화면과 같은 코드(newContent, verify, translate, outdated)로 주고받음
 */
public enum TodoListKind {
    NEW_CONTENT("newContent"),
    VERIFY("verify"),
    TRANSLATE("translate"),
    OUTDATED("outdated");

    private final String code;

    TodoListKind(String code) {
        this.code = code;
    }

    public String code() {
        return code;
    }

    /** 화면 코드 > 목록 종류 (모르는 코드는 빈 값) */
    public static Optional<TodoListKind> fromCode(String code) {
        return Arrays.stream(values()).filter(kind -> kind.code.equals(code)).findFirst();
    }
}
