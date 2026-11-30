package backend.shared.handlers;

import java.util.List;
import java.util.UUID;
import org.slf4j.event.Level;

import backend.ride_request.exceptions.InvalidRideRequestStateException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingPathVariableException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import backend.shared.dto.ErrorResponseDto;
import backend.auth.exceptions.EmailAlreadyRegisteredException;
import backend.auth.exceptions.GoogleAccountException;
import backend.auth.exceptions.InvalidCredentialsException;
import backend.ride_offer.exceptions.InvalidRideOfferStateException;
import backend.ride_offer.exceptions.InvalidSeatsCapacityException;
import backend.ride_offer.exceptions.RideOfferNotDepartedException;
import backend.ride_booking.exceptions.DuplicateRideBookingException;
import backend.ride_booking.exceptions.IncompatibleRideBookingException;
import backend.ride_booking.exceptions.InvalidRideBookingStateException;
import backend.security.exceptions.InvalidGoogleTokenException;
import backend.security.exceptions.TokenJwtInvalidException;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private ResponseEntity<ErrorResponseDto> buildResponse(
        Exception e, HttpServletRequest request, HttpStatus status,
        String message, List<String> details) {

        String errorId = UUID.randomUUID().toString();

        if (status.is5xxServerError()) {
            logger.error("ErrorId={} | Path={} | Status={} | Exception={}",
                errorId, request.getRequestURI(), status.value(), e.toString(), e);
        } else {
            logClientError(errorId, e, request, status);
        }

        return respond(status, message, details);
    }

    private void logClientError(String errorId, Exception e, HttpServletRequest request, HttpStatus status) {
        Level level = switch (status) {
            case BAD_REQUEST, CONFLICT -> Level.INFO;
            case NOT_FOUND, METHOD_NOT_ALLOWED -> Level.DEBUG;
            default -> Level.WARN; // 401, 403, 422
        };

        logger.atLevel(level).log("ErrorId={} | Path={} | Status={} | Exception={} | Message={}",
            errorId, request.getRequestURI(), status.value(), e.getClass().getSimpleName(), e.getMessage());
    }

    private ResponseEntity<ErrorResponseDto> respond(HttpStatus status, String message, List<String> details) {
        return ResponseEntity.status(status).body(new ErrorResponseDto(message, details));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponseDto> handleValidation(MethodArgumentNotValidException e, HttpServletRequest request) {
        List<String> details = e.getBindingResult().getFieldErrors()
                .stream()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .toList();
        return buildResponse(e, request, HttpStatus.UNPROCESSABLE_CONTENT, "Falha na validação", details);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponseDto> handleConstraintViolation(ConstraintViolationException e, HttpServletRequest request) {
        List<String> details = e.getConstraintViolations()
                .stream()
                .map(v -> v.getPropertyPath() + ": " + v.getMessage())
                .toList();
        return buildResponse(e, request, HttpStatus.UNPROCESSABLE_CONTENT, "Falha na validação", details);
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<ErrorResponseDto> handleEntityNotFound(EntityNotFoundException e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.UNPROCESSABLE_CONTENT, "Entidade não encontrada", null);
    }
    
    @ExceptionHandler({
        InvalidSeatsCapacityException.class,
        RideOfferNotDepartedException.class,
        IncompatibleRideBookingException.class
    })
    public ResponseEntity<ErrorResponseDto> handleBusinessValidation(Exception e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.UNPROCESSABLE_CONTENT, e.getMessage(), null);
    }

    @ExceptionHandler({MissingServletRequestParameterException.class, MissingPathVariableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ErrorResponseDto> handleBadParameter(Exception e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.BAD_REQUEST, "Parâmetros inválidos", null);
    }
    
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ErrorResponseDto> handleMethodNotSupported(HttpRequestMethodNotSupportedException e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.METHOD_NOT_ALLOWED,
        "Método HTTP inválido para essa requisição", null);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponseDto> handleNoResourceFound(NoResourceFoundException e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.NOT_FOUND, "Recurso não encontrado", null);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponseDto> handleInvalidBody(HttpMessageNotReadableException e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.BAD_REQUEST, "Body da requisição inválido ou ausente", null);
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorResponseDto> handleBadCredentials(Exception e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.UNAUTHORIZED, "Credenciais inválidas", null);
    }

    @ExceptionHandler({InvalidCredentialsException.class, GoogleAccountException.class})
    public ResponseEntity<ErrorResponseDto> handleAuth(Exception e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.UNAUTHORIZED, e.getMessage(), null);
    }

    @ExceptionHandler(TokenJwtInvalidException.class)
    public ResponseEntity<ErrorResponseDto> handleInvalidJwt(TokenJwtInvalidException e, HttpServletRequest request) {
        logger.debug("Path={} | Exception={}", request.getRequestURI(), e.getClass().getSimpleName());
        return respond(HttpStatus.UNAUTHORIZED, e.getMessage(), null);
    }

    @ExceptionHandler(InvalidGoogleTokenException.class)
    public ResponseEntity<ErrorResponseDto> handleInvalidGoogleToken(InvalidGoogleTokenException e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.UNAUTHORIZED, e.getMessage(), null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponseDto> handleAccessDenied(AccessDeniedException e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.FORBIDDEN, "Acesso negado", null);
    }

    @ExceptionHandler({
            EmailAlreadyRegisteredException.class,
            InvalidRideOfferStateException.class,
            InvalidRideRequestStateException.class,
            InvalidRideBookingStateException.class,
            DuplicateRideBookingException.class,
    })
    public ResponseEntity<ErrorResponseDto> handleConflict(Exception e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.CONFLICT, e.getMessage(), null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponseDto> handleGeneric(Exception e, HttpServletRequest request) {
        return buildResponse(e, request, HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno do servidor", null);
    }
}