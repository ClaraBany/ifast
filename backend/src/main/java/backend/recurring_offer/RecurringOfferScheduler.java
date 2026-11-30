package backend.recurring_offer;

import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Slf4j
@Component
@AllArgsConstructor
public class RecurringOfferScheduler {
    private final RecurringOfferRepository recurringOfferRepository;
    private final RecurringOfferService recurringOfferService;

    @Scheduled(cron = "0 0 0 * * *")
    public void generateRideOffers() {
        LocalDate today = LocalDate.now();

        for (Long id : recurringOfferRepository.findActiveIds(today)) {
            try {
                recurringOfferService.generateOffers(id, today);
            } catch (Exception e) {
                log.error("Falha ao gerar ofertas da oferta recorrente {}", id, e);
            }
        }
    }
}