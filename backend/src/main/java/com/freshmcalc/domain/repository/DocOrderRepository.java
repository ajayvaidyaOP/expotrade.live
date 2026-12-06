package com.freshmcalc.domain.repository;

import com.freshmcalc.domain.entity.DocOrder;
import com.freshmcalc.domain.entity.DocOrderStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DocOrderRepository extends JpaRepository<DocOrder, Long> {
    List<DocOrder> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<DocOrder> findAllByOrderByCreatedAtDesc();
    List<DocOrder> findByStatusOrderByCreatedAtDesc(DocOrderStatus status);
    boolean existsByOrderNo(String orderNo);
    Optional<DocOrder> findByPaymentId(Long paymentId);
}
