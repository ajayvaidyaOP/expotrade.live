package com.freshmcalc.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Minimal Razorpay REST client: create an order and verify signatures.
 *
 * It replaces the official Java SDK calls, which failed on this setup with
 * "ClassCastException: String cannot be cast to [C". Only the Java standard library and
 * Jackson (already part of Spring Boot) are used.
 */
public final class RazorpayApi {

    private static final Logger log = LoggerFactory.getLogger(RazorpayApi.class);
    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private static final String ORDERS_URL = "https://api.razorpay.com/v1/orders";

    private RazorpayApi() {}

    /** Thrown when Razorpay rejects the request or cannot be reached. */
    public static class RazorpayApiException extends RuntimeException {
        private final int status;

        public RazorpayApiException(String message, int status) {
            super(message);
            this.status = status;
        }

        public int getStatus() {
            return status;
        }

        /** 401 means the key id / secret are wrong. */
        public boolean isAuthFailure() {
            return status == 401;
        }
    }

    /** Creates an order and returns its id (order_xxxxxxxx). Amount is in paise. */
    public static String createOrder(String keyId, String keySecret, long amountPaise, String receipt, Map<String, Object> notes) {
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()) {
            throw new RazorpayApiException("Razorpay keys are not configured", 0);
        }
        try {
            String body = MAPPER.writeValueAsString(Map.of(
                "amount", amountPaise,
                "currency", "INR",
                "receipt", receipt.length() > 40 ? receipt.substring(0, 40) : receipt,
                "notes", notes == null ? Map.of() : notes));
            String basic = Base64.getEncoder().encodeToString((keyId.trim() + ":" + keySecret.trim()).getBytes(StandardCharsets.UTF_8));
            HttpRequest request = HttpRequest.newBuilder(URI.create(ORDERS_URL))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Basic " + basic)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
            HttpResponse<String> response = HTTP.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) {
                log.error("Razorpay order creation returned HTTP {}: {}", response.statusCode(), response.body());
                throw new RazorpayApiException("Razorpay returned HTTP " + response.statusCode(), response.statusCode());
            }
            JsonNode json = MAPPER.readTree(response.body());
            String id = json.path("id").asText("");
            if (id.isBlank()) {
                log.error("Razorpay order response had no id: {}", response.body());
                throw new RazorpayApiException("Razorpay response had no order id", response.statusCode());
            }
            return id;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RazorpayApiException("Razorpay request was interrupted", 0);
        } catch (IOException e) {
            log.error("Could not reach Razorpay: {}", e.toString());
            throw new RazorpayApiException("Could not reach Razorpay", 0);
        }
    }

    /** Checkout signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
    public static boolean verifyPaymentSignature(String orderId, String paymentId, String signature, String keySecret) {
        return verify(orderId + "|" + paymentId, signature, keySecret);
    }

    /** Webhook signature: HMAC_SHA256(raw body, webhook secret). */
    public static boolean verifyWebhookSignature(String payload, String signature, String webhookSecret) {
        return verify(payload, signature, webhookSecret);
    }

    private static boolean verify(String data, String signature, String secret) {
        if (data == null || signature == null || signature.isBlank() || secret == null || secret.isBlank()) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.trim().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
            return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), signature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            return false;
        }
    }
}
