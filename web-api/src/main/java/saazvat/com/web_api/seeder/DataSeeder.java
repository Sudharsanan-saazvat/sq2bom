package saazvat.com.web_api.seeder;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import saazvat.com.web_api.enums.Role;
import saazvat.com.web_api.model.User;
import saazvat.com.web_api.repository.UserRepository;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        seedAdmin();
    }

    private void seedAdmin() {
        if (userRepository.findByUsername("admin").isPresent()) {
            log.info("DataSeeder: admin user already exists, skipping.");
            return;
        }

        User admin = User.builder()
                .username("admin")
                .password(passwordEncoder.encode("admin123"))
                .fullName("System Admin")
                .role(Role.ADMIN)
                .email("admin@docengine.com")
                .build();

        userRepository.save(admin);
        log.info("DataSeeder: default admin created → username: admin / password: admin123");
    }
}
