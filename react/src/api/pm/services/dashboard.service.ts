import apiClient from '../client';
import { API_ENDPOINTS } from '../endpoints';
import { dashboardMock } from '../mock/dashboard.mock';
import { buildSmltExcnRpt } from '../mock/excnRpt.mock';
import { USE_MOCK, mockResponse } from '../mock';
import type {
    DsbdBaseInfoDto,
    DsbdCategory,
    DsbdFcltCardDto,
    DsbdHeaderDto,
    DsbdRsltDto,
    FcltQueueScenarioDto,
    FcltQueueScenarioReq,
    SmltExcnRptDto,
    SmltType,
    TmnlId,
    TmnlSmryDto,
} from '@/types/api.types';

export const dashboardService = {
    getBaseInfo: async (
        ymd: string,
        smltId = '',
        smltType: SmltType = 'DAILY',
    ): Promise<DsbdBaseInfoDto> => {
        if (smltType === 'USER') {
            if (USE_MOCK) return mockResponse(dashboardMock.getUserBaseInfo(smltId, ymd));

            const response = await apiClient.post<DsbdBaseInfoDto>(
                API_ENDPOINTS.DSBD_USER_BASE_INFO,
                { smltId },
            );

            return response.data;
        }

        if (USE_MOCK) return mockResponse(dashboardMock.getBaseInfo(ymd, smltId));

        const response = await apiClient.post<DsbdBaseInfoDto>(API_ENDPOINTS.DSBD_BASE_INFO, {
            ymd,
            ...(smltId ? { smltId } : {}),
        });

        return response.data;
    },

    getHeader: async (ymd: string, hhmm: string): Promise<DsbdHeaderDto> => {
        if (USE_MOCK) return mockResponse(dashboardMock.getHeader(), { loading: true });

        const response = await apiClient.post<DsbdHeaderDto>(
            API_ENDPOINTS.DSBD_HEADER,
            { ymd, hhmm },
            { params: { loading: true } },
        );

        return response.data;
    },

    // intrvlMin 은 요약 블록이 세는 구간 길이 — hhmm 부터 이만큼 안에 출발하는 편만 센다
    getTmnlSmry: async (
        smltId: string,
        tmnlId: TmnlId,
        hhmm: string,
        intrvlMin: number,
        category: DsbdCategory,
    ): Promise<TmnlSmryDto> => {
        if (USE_MOCK) {
            return mockResponse(dashboardMock.getTmnlSmry(tmnlId, hhmm, intrvlMin, category), {
                loading: true,
            });
        }

        const response = await apiClient.post<TmnlSmryDto>(
            API_ENDPOINTS.DSBD_TMNL_SMRY,
            { smltId, tmnlId, hhmm, intrvlMin, category },
            { params: { loading: true } },
        );

        return response.data;
    },

    getTmnlRsltByTime: async (
        smltId: string,
        tmnlId: TmnlId,
        category: DsbdCategory,
    ): Promise<DsbdRsltDto[]> => {
        if (USE_MOCK) return mockResponse(dashboardMock.getTmnlRsltByTime(tmnlId, category));

        const response = await apiClient.post<DsbdRsltDto[]>(API_ENDPOINTS.DSBD_TMNL_RSLT, {
            smltId,
            tmnlId,
            category,
        });

        return response.data;
    },

    getFcltCardList: async (
        smltId: string,
        tmnlId: TmnlId,
        hhmm: string,
        fcltType: 'CHKN' | 'DEP',
    ): Promise<DsbdFcltCardDto[]> => {
        if (USE_MOCK) return mockResponse(dashboardMock.getFcltCardList(tmnlId, hhmm, fcltType));

        const response = await apiClient.post<DsbdFcltCardDto[]>(API_ENDPOINTS.DSBD_FCLT_CARD, {
            smltId,
            tmnlId,
            hhmm,
            fcltType,
        });

        return response.data;
    },

    // 실행경과 팝업 — 실행이 CAST 에 보낸 운항편 · 배정, 빠진 출발편과 사유, 출국장 · 보안검색 조건
    getSmltExcnRpt: async (smltId: string, smltType: SmltType): Promise<SmltExcnRptDto> => {
        if (USE_MOCK) return mockResponse(buildSmltExcnRpt(smltId, smltType), { loading: true });

        const response = await apiClient.post<SmltExcnRptDto>(
            API_ENDPOINTS.DSBD_SMLT_EXCN_RPT,
            { smltId },
            { params: { loading: true } },
        );

        return response.data;
    },

    getFcltQueueScenario: async (req: FcltQueueScenarioReq): Promise<FcltQueueScenarioDto> => {
        if (USE_MOCK) return mockResponse(dashboardMock.getFcltQueueScenario(req));

        const response = await apiClient.post<FcltQueueScenarioDto>(
            API_ENDPOINTS.DSBD_FCLT_QUEUE_SCENARIO,
            req,
        );

        return response.data;
    },
};
