package com.freshmcalc.config;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Fail fast instead of running the production profile with public dev defaults. */
@Component
@Profile("prod")
public class ProductionSecurityGuard {

    private static final String DEV_JWT = "change-me-in-production-this-must-be-at-least-256-bits-long";

    public ProductionSecurityGuard(
            @Value("${jwt.secret:}") String jwtSecret,
            @Value("${spring.datasource.password:}") String databasePassword,
            @Value("${spring.datasource.username:}") String databaseUsername,
            @Value("${spring.datasource.url:}") String databaseUrl,
            @Value("${app.admin.email:}") String adminEmail,
            @Value("${app.admin.password:}") String adminPassword,
            @Value("${razorpay.test-mode:true}") boolean razorpayTestMode,
            @Value("${razorpay.key-id:}") String razorpayKeyId,
            @Value("${razorpay.key-secret:}") String razorpayKeySecret,
            @Value("${razorpay.webhook-secret:}") String razorpayWebhookSecret,
            @Value("${cors.allowed-origins:}") String allowedOrigins,
            @Value("${app.public-url:}") String publicUrl,
            @Value("${app.mail.expose-reset-link:false}") boolean exposeResetLink) {
        if (jwtSecret == null || jwtSecret.isBlank() || DEV_JWT.equals(jwtSecret) || keyBytes(jwtSecret) < 32) {
            throw new IllegalStateException("Production requires a random JWT_SECRET with at least 256 bits of key material.");
        }
        if (databasePassword == null || databasePassword.isBlank() || databasePassword.length() < 20) {
            throw new IllegalStateException("Production requires a strong DB_PASSWORD of at least 20 characters.");
        }
        if (!"expotrade_live_app".equals(databaseUsername)) {
            throw new IllegalStateException("Production DB_USERNAME must be the dedicated expotrade_live_app user.");
        }
        if (databaseUrl == null || !databaseUrl.matches("jdbc:mysql://(?:127\\.0\\.0\\.1|localhost):3306/expotrade_live(?:\\?.*)?")) {
            throw new IllegalStateException("Production DB_URL must target the isolated MySQL database expotrade_live on port 3306.");
        }
        if (adminEmail == null || !adminEmail.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalStateException("Production requires a valid ADMIN_EMAIL for the initial administrator.");
        }
        if (adminPassword != null && !adminPassword.isBlank()
                && (adminPassword.length() < 16 || "Admin@123".equals(adminPassword) || "12345678".equals(adminPassword))) {
            throw new IllegalStateException("A configured production ADMIN_PASSWORD must be at least 16 characters and not a known development value.");
        }
        boolean hasRazorpayId = razorpayKeyId != null && !razorpayKeyId.isBlank();
        boolean hasRazorpaySecret = razorpayKeySecret != null && !razorpayKeySecret.isBlank();
        if (hasRazorpayId != hasRazorpaySecret) {
            throw new IllegalStateException("Configure both Razorpay API credentials or leave both empty.");
        }
        if (hasRazorpayId && (razorpayWebhookSecret == null || razorpayWebhookSecret.isBlank())) {
            throw new IllegalStateException("Configure RAZORPAY_WEBHOOK_SECRET whenever checkout credentials are enabled.");
        }
        if (razorpayTestMode && hasRazorpayId && !razorpayKeyId.startsWith("rzp_test_")) {
            throw new IllegalStateException("Test mode requires a Razorpay test key; live credentials require explicit live mode.");
        }
        if (!razorpayTestMode && (!hasRazorpayId || !razorpayKeyId.startsWith("rzp_live_"))) {
            throw new IllegalStateException("Live Razorpay mode requires explicitly configured live API credentials.");
        }
        if (publicUrl == null || !publicUrl.matches("https://(?:www\\.)?expotrade\\.live")) {
            throw new IllegalStateException("Production APP_PUBLIC_URL must use https://expotrade.live (or www). ");
        }
        if (allowedOrigins == null || allowedOrigins.isBlank() || allowedOrigins.contains("*")
                || java.util.Arrays.stream(allowedOrigins.split(",")).map(String::trim)
                .anyMatch(origin -> !origin.equals("https://expotrade.live") && !origin.equals("https://www.expotrade.live"))) {
            throw new IllegalStateException("Production CORS must be restricted to the HTTPS ExpoTrade Live domain.");
        }
        if (exposeResetLink) {
            throw new IllegalStateException("APP_MAIL_EXPOSE_RESET_LINK must be false in production.");
        }
    }

    private static int keyBytes(String secret) {
        String value = secret.trim();
        try {
            return Base64.getDecoder().decode(value).length;
        } catch (IllegalArgumentException ignored) {
            // Try Base64URL before treating the value as a plain-text passphrase.
        }
        try {
            return Base64.getUrlDecoder().decode(value).length;
        } catch (IllegalArgumentException ignored) {
            return value.getBytes(StandardCharsets.UTF_8).length;
        }
    }
}
