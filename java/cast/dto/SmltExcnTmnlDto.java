package aoms.pm.cast.dto;

import java.util.ArrayList;
import java.util.List;

import aoms.pm.cast.enums.TerminalKind;

import lombok.Getter;
import lombok.Setter;

/** 실행경과 — 터미널별 출국장 운영시간 · 보안검색대 수 (사용자 조건 화면 · 출국장 탭과 같은 DepGateDto) */
@Getter
@Setter
public class SmltExcnTmnlDto {
	private TerminalKind tmnlId;
	private List<DepGateDto> dptgtList = new ArrayList<>();
}
