package backend.recurring_offer;

import backend.shared.enums.Neighborhoods;
import backend.user.User;
import backend.vehicle.VehicleDto;
import backend.vehicle.VehicleDtoConverter;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;

@Getter
@Setter
@Entity
@Table(name = "recurring_offer")
@EntityListeners(AuditingEntityListener.class)
public class RecurringOffer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "driver_id", nullable = false)
    private User driver;

    @Convert(converter = VehicleDtoConverter.class)
    @Column(columnDefinition = "json")
    private VehicleDto vehicle;

    @Column(nullable = false)
    private int seatsCapacity;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private Neighborhoods origin;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private Neighborhoods destination;

    @Column(nullable = false)
    private LocalTime departureTime;

    @Column(nullable = false)
    private Boolean isRoundTrip;

    @Column(nullable = true)
    private LocalTime returnTime;

    @Column(nullable = true, length = 500)
    private String description;

    @ElementCollection(fetch = FetchType.EAGER)
    @Column(name = "week_day", nullable = false)
    @Enumerated(EnumType.STRING)
    private Set<DayOfWeek> weekDays = new HashSet<>();

    @Column(nullable = false)
    private LocalDate dateLimit;

    @Column(nullable = true)
    private LocalDate lastCreated;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private LocalDateTime updatedAt;
}