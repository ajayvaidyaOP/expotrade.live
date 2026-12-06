package com.freshmcalc.domain.service;

import com.freshmcalc.domain.entity.DocFile;
import com.freshmcalc.domain.repository.DocFileRepository;
import com.freshmcalc.exception.BadRequestException;
import com.freshmcalc.exception.ResourceNotFoundException;
import java.io.IOException;
import java.util.Locale;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/** Stores the files customers attach to a document order (PAN scan, photo, certificate...). */
@Service
public class DocumentFileService {

    public static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_EXT = Set.of("pdf", "jpg", "jpeg", "png");

    private final DocFileRepository repository;

    public DocumentFileService(DocFileRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public DocFile store(Long userId, MultipartFile file) {
        if (file == null || file.isEmpty()) throw new BadRequestException("Choose a file to upload.");
        if (file.getSize() > MAX_BYTES) throw new BadRequestException("The file is too large. Maximum size is 5 MB.");
        String name = cleanName(file.getOriginalFilename());
        String ext = name.contains(".") ? name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT) : "";
        if (!ALLOWED_EXT.contains(ext)) throw new BadRequestException("Only PDF, JPG or PNG files are allowed.");
        try {
            DocFile f = new DocFile();
            f.setUserId(userId);
            f.setFileName(name);
            f.setContentType(switch (ext) {
                case "pdf" -> "application/pdf";
                case "png" -> "image/png";
                default -> "image/jpeg";
            });
            f.setSizeBytes(file.getSize());
            f.setData(file.getBytes());
            return repository.save(f);
        } catch (IOException e) {
            throw new BadRequestException("Could not read the uploaded file. Please try again.");
        }
    }

    /** True when the file exists and belongs to this customer (used to validate order answers). */
    @Transactional(readOnly = true)
    public boolean ownedBy(Long fileId, Long userId) {
        return repository.existsByIdAndUserId(fileId, userId);
    }

    /** Rejects an order whose file answers point at files that this customer did not upload. */
    @Transactional(readOnly = true)
    public void requireOwnedAnswers(Long userId, java.util.Map<String, String> answers) {
        if (answers == null) return;
        for (String v : answers.values()) {
            if (v != null && v.startsWith("file:")) {
                try {
                    long id = Long.parseLong(v.substring(5, v.indexOf('|') < 0 ? v.length() : v.indexOf('|')));
                    if (!repository.existsByIdAndUserId(id, userId)) throw new BadRequestException("An uploaded file was not found. Please upload it again.");
                } catch (NumberFormatException e) {
                    throw new BadRequestException("An uploaded file was not valid. Please upload it again.");
                }
            }
        }
    }

    @Transactional(readOnly = true)
    public DocFile get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("File not found: " + id));
    }

    private static String cleanName(String original) {
        String n = original == null ? "file" : original.replace('\\', '/');
        n = n.substring(n.lastIndexOf('/') + 1).replaceAll("[^A-Za-z0-9._ -]", "_").trim();
        if (n.isEmpty()) n = "file";
        return n.length() > 120 ? n.substring(n.length() - 120) : n;
    }
}
