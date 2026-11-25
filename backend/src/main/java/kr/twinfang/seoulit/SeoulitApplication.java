package kr.twinfang.seoulit;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * 서울릿 백엔드 진입점: 엔진 S1~S7, 여행자 API, 재단 대시보드 API
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class SeoulitApplication {

    public static void main(String[] arguments) {
        SpringApplication.run(SeoulitApplication.class, arguments);
    }
}
