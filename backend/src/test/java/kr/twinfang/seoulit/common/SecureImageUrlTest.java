package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class SecureImageUrlTest {

    @Test
    void upgradesHttpToHttps() {
        assertThat(SecureImageUrl.from("http://tong.visitkorea.or.kr/a.jpg"))
                .isEqualTo("https://tong.visitkorea.or.kr/a.jpg");
    }

    @Test
    void keepsHttps() {
        assertThat(SecureImageUrl.from("https://culture.seoul.go.kr/a.jpg"))
                .isEqualTo("https://culture.seoul.go.kr/a.jpg");
    }

    @Test
    void returnsNullForNullEmptyOrOtherSchemes() {
        assertThat(SecureImageUrl.from(null)).isNull();
        assertThat(SecureImageUrl.from("")).isNull();
        assertThat(SecureImageUrl.from("ftp://example.com/a.jpg")).isNull();
    }
}
