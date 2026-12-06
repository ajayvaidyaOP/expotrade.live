package com.freshmcalc.config;

import jakarta.servlet.MultipartConfigElement;
import org.springframework.boot.web.servlet.MultipartConfigFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.unit.DataSize;

/** Allows document uploads up to 5 MB (Spring's default is 1 MB). No application.yml change needed. */
@Configuration
public class MultipartConfig {

    @Bean
    public MultipartConfigElement multipartConfigElement() {
        MultipartConfigFactory factory = new MultipartConfigFactory();
        factory.setMaxFileSize(DataSize.ofMegabytes(6));
        factory.setMaxRequestSize(DataSize.ofMegabytes(7));
        return factory.createMultipartConfig();
    }
}
