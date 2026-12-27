package aoms.pm.castapi.domains;

import java.nio.file.Path;
import java.nio.file.Paths;

final class CastModelFile {
    private static final String MODEL_DIR = "cast";

    private CastModelFile() {
        throw new UnsupportedOperationException("생성자를 제공하지 않습니다.");
    }

    static Path resolve(String webAppPath, String modelFileNm) {
        if (webAppPath == null) throw new IllegalStateException("웹 애플리케이션 경로를 확인할 수 없습니다.");
        if (modelFileNm == null || modelFileNm.isBlank()) throw new IllegalStateException("CAST 모델 파일명이 없습니다.");

        Path baseDir = Paths.get(webAppPath, MODEL_DIR).toAbsolutePath().normalize();
        Path file = Paths.get(baseDir.toString(), modelFileNm).normalize();
        if (!file.startsWith(baseDir)) throw new IllegalStateException("CAST 모델 파일 경로가 올바르지 않습니다.");

        return file;
    }
}
