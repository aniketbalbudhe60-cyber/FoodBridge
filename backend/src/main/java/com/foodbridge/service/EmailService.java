package com.foodbridge.service;

import com.foodbridge.exception.DeliveryException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private static final Logger log = LoggerFactory.getLogger(EmailService.class);
    private final JavaMailSender sender;
    private final String from;
    private final boolean configured;
    private final boolean preview;

    public EmailService(
            ObjectProvider<JavaMailSender> senders,
            @Value("${spring.mail.host:}") String host,
            @Value("${foodbridge.mail.from:}") String from,
            @Value("${foodbridge.mail.preview:false}") boolean preview) {
        this.sender = senders.getIfAvailable();
        this.from = from;
        this.configured = !host.isBlank() && sender != null && !from.isBlank();
        this.preview = host.isBlank() && preview;
    }

    public boolean isPreview() {
        return preview;
    }

    public void sendOtp(String to, String subject, String body) {
        if (preview) return;
        if (!configured) {
            throw new DeliveryException("Email delivery is not configured. Please contact the administrator.");
        }
        if (!sendEmail(to, subject, body)) {
            throw new DeliveryException("We couldn’t send the code. Please try again later.");
        }
    }

    // Account status updates remain valid even if their optional email fails.
    public boolean sendEmail(String to, String subject, String body) {
        if (!configured) return false;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        try {
            sender.send(message);
            return true;
        } catch (MailException ex) {
            log.warn("SMTP delivery failed ({})", ex.getClass().getSimpleName());
            return false;
        }
    }
}
