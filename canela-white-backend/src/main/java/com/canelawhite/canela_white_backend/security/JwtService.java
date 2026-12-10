package com.canelawhite.canela_white_backend.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final SecretKey key;
    private final long expirationMinutes;

    public JwtService(@Value("${app.jwt.secret:}") String secret,
                      @Value("${app.jwt.expiration-minutes:480}") String expirationMinutes) {
        String cleanSecret = secret == null ? "" : secret.trim();
        byte[] keyBytes;
        try {
            keyBytes = Decoders.BASE64.decode(cleanSecret);
        } catch (Exception ex) {
            keyBytes = cleanSecret.getBytes(StandardCharsets.UTF_8);
        }
        if (keyBytes.length < 32) {
            keyBytes = Arrays.copyOf(keyBytes, 32);
        }
        this.key = Keys.hmacShaKeyFor(keyBytes);

        long parsedExp = 480L;
        try {
            parsedExp = Long.parseLong(expirationMinutes.trim());
        } catch (Exception ignored) {
        }
        this.expirationMinutes = parsedExp;
        System.out.println("JWT_INIT_OK keyBytes=" + keyBytes.length + " expMin=" + this.expirationMinutes);
    }

    public String generar(String username) {
        Instant ahora = Instant.now();
        return Jwts.builder()
                .subject(username)
                .issuedAt(Date.from(ahora))
                .expiration(Date.from(ahora.plus(expirationMinutes, ChronoUnit.MINUTES)))
                .signWith(key)
                .compact();
    }

    /** Lanza JwtException si el token es inválido, está alterado o venció. */
    public String extraerUsername(String token) {
        return Jwts.parser().verifyWith(key).build()
                .parseSignedClaims(token).getPayload().getSubject();
    }

    public long getExpirationMinutes() {
        return expirationMinutes;
    }
}