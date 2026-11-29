package backend.user.dto;

import backend.shared.enums.Neighborhoods;
import backend.user.User;
import backend.user.enums.UserRole;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter 
@Setter 
@AllArgsConstructor 
public class UserDto {
    private Long id;
    private String name;
    private String email;
    private String pictureUrl;
    private String phoneNumber;
    private Neighborhoods address;
    private UserRole role;

    public UserDto(User user) {
        this.id = user.getId();
        this.name = user.getName();
        this.email = user.getEmail();
        this.pictureUrl = user.getPictureUrl();
        this.phoneNumber = user.getPhoneNumber();
        this.address = user.getAddress();
        this.role = user.getRole();
    }
}   