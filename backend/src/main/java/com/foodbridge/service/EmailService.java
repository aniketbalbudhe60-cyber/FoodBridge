package com.foodbridge.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String fromAddress;

    public EmailService(
            @Autowired(required = false) JavaMailSender mailSender,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${foodbridge.mail.from:noreply@foodbridge.org}") String fromAddress) {
        this.mailSender = mailSender;
        this.mailHost = mailHost;
        this.fromAddress = fromAddress;
    }

    public boolean isSmtpConfigured() {
        return mailSender != null && mailHost != null && !mailHost.isBlank();
    }

    public void sendEmail(String to, String subject, String body) {
        if (isSmtpConfigured()) {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setFrom(fromAddress);
                message.setTo(to);
                message.setSubject(subject);
                message.setText(body);
                mailSender.send(message);
                return;
            } catch (Exception ex) {
                log.warn("Failed to send SMTP email to {} ({}); logging fallback", to, ex.getMessage());
            }
        }
        log.info("[Email Preview] To: {} | Subject: {} | Body: {}", to, subject, body);
    }
}
