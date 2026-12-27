package aoms.pm.castapi.service;

import aoms.pm.castapi.log.CastApiContext;
import aoms.pm.cmmn.dto.CastReqGetResourceDto;
import aoms.pm.cmmn.dto.CastReqGetResourceInformationDto;

public interface CastApiService {
    public String retrieveResourceInformation(String param);
    public String retrieveResourceInformation(String param, CastApiContext context);
    public String retrieveResourceInformation(CastReqGetResourceInformationDto infoDto);
    public String retrieveResource(String param, String webAppPath);
    public String retrieveResource(String param, CastApiContext context, String webAppPath);
    public String retrieveResource(CastReqGetResourceDto resourceDto, String webAppPath);
    public String saveResult(String param, String webAppPath);
    public String saveResult(String param, CastApiContext context, String webAppPath);
}
