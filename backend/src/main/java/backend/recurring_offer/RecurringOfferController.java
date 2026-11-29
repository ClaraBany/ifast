package backend.recurring_offer;

import backend.recurring_offer.dto.CreateRecurringOfferDto;
import backend.recurring_offer.dto.RecurringOfferDto;
import backend.recurring_offer.dto.RecurringOfferSummaryDto;
import backend.shared.dto.IdResponseDto;
import backend.user.User;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/recurring-offers")
@AllArgsConstructor
public class RecurringOfferController {
    private final RecurringOfferService recurringOfferService;

    @GetMapping
    public ResponseEntity<List<RecurringOfferSummaryDto>> getAll(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(recurringOfferService.getAll(user));
    }

    @GetMapping("/{recurringOfferId}")
    public ResponseEntity<RecurringOfferDto> get(@PathVariable Long recurringOfferId,
                                                 @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(recurringOfferService.get(recurringOfferId, user));
    }

    @PostMapping
    public ResponseEntity<IdResponseDto> create(@Valid @RequestBody CreateRecurringOfferDto dto,
                                                @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(recurringOfferService.create(dto, user));
    }

    @PutMapping("/{recurringOfferId}")
    public ResponseEntity<IdResponseDto> update(@PathVariable Long recurringOfferId,
                                                @Valid @RequestBody CreateRecurringOfferDto dto,
                                                @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(recurringOfferService.update(recurringOfferId, dto, user));
    }

    @DeleteMapping("/{recurringOfferId}")
    public ResponseEntity<Void> delete(@PathVariable Long recurringOfferId,
                                       @AuthenticationPrincipal User user) {
        recurringOfferService.delete(recurringOfferId, user);
        return ResponseEntity.noContent().build();
    }
}