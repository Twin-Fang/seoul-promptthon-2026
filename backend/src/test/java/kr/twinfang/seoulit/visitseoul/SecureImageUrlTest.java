package kr.twinfang.seoulit.visitseoul;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class SecureImageUrlTest {

    @Test
    void upgradesHttpToHttps() {
        assertThat(SecureImageUrl.toSecureOrNull("http://tong.visitkorea.or.kr/a.jpg"))
                .isEqualTo("https://tong.visitkorea.or.kr/a.jpg");
    }

    @Test
    void keepsHttps() {
        assertThat(SecureImageUrl.toSecureOrNull("https://culture.seoul.go.kr/a.jpg"))
                .isEqualTo("https://culture.seoul.go.kr/a.jpg");
    }

    @Test
    void returnsNullForNullEmptyOrOtherSchemes() {
        assertThat(SecureImageUrl.toSecureOrNull(null)).isNull();
        assertThat(SecureImageUrl.toSecureOrNull("")).isNull();
        assertThat(SecureImageUrl.toSecureOrNull("ftp://example.com/a.jpg")).isNull();
    }
}
