package backend.recurring_offer;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RecurringOfferRepository extends JpaRepository<RecurringOffer, Long> {
    List<RecurringOffer> findByDriverIdOrderByCreatedAtDesc(Long driverId);

    Optional<RecurringOffer> findByIdAndDriverId(Long id, Long driverId);

    @Query("select r.id from RecurringOffer r where r.dateLimit >= :today")
    List<Long> findActiveIds(@Param("today") LocalDate today);
}