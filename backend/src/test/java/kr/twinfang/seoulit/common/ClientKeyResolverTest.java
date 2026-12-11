package kr.twinfang.seoulit.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class ClientKeyResolverTest {

    @Test
    void behindPrivateProxiesUsesRightmostPublicAddress() {
        MockHttpServletRequest request = request("172.17.0.1", "1.2.3.4, 203.0.113.9, 172.17.0.1");

        assertThat(ClientKeyResolver.resolveClientAddress(request)).isEqualTo("203.0.113.9");
    }

    @Test
    void ignoresForwardedHeaderOfDirectPublicRequest() {
        MockHttpServletRequest request = request("203.0.113.9", "1.2.3.4");

        assertThat(ClientKeyResolver.resolveClientAddress(request)).isEqualTo("203.0.113.9");
        assertThat(ClientKeyResolver.toClientKey(request)).hasSize(64).doesNotContain("203.0.113.9");
    }

    private MockHttpServletRequest request(String remoteAddress, String forwardedFor) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr(remoteAddress);
        request.addHeader("X-Forwarded-For", forwardedFor);
        return request;
    }
}
