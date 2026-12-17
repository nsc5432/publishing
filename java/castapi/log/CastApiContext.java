package aoms.pm.castapi.log;

import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;

import lombok.extern.slf4j.Slf4j;

@Slf4j
public class CastApiContext {
    private final List<Consumer<PrintWriter>> errors = new ArrayList<>();

    public void addException(Exception exception) {
        String errorId = UUID.randomUUID().toString().substring(0, 8);
        log.error("CAST API 처리중 예외발생 [errorId={}]", errorId, exception);
        addFailure("처리중 오류가 발생했습니다. 오류 ID: " + errorId);
    }

    public void addFailure(String reason) {
        errors.add(writer -> writer.println(reason));
    }

    public boolean hasErrors() {
        return !errors.isEmpty();
    }

    public String formatErrors(String castApiTypeCd) {
        StringWriter output = new StringWriter();
        try (PrintWriter writer = new PrintWriter(output)) {
            writer.println("API 유형 코드=" + castApiTypeCd);

            for (int i = 0; i < errors.size(); i++) {
                writer.println("오류[" + (i + 1) + "]");
                errors.get(i).accept(writer);
            }

            writer.flush();
        }
        return output.toString();
    }
}
