package ma.archi.eventplatform.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminStatsDto {

    private long totalEvents;
    private long totalTicketsSold;
    private double totalRevenue;
}
