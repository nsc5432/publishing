package aoms.pm.cast.dto;

import lombok.Getter;
import lombok.Setter;

/** 일일 리소스 응답 기록 1건 (TN_PM_SMLT_DALY_RSRC_SNAP) */
@Getter
@Setter
public class SmltExcnRsrcSnapDto {
	private Long rsrcSnapId;
	private String crtrYmd;
	private String regDt; // yyyyMMddHHmmss
	private Integer snapRowCnt;
	private Integer exclRowCnt;
}
