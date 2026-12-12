package com.scientia.mercatus.repository;

import com.scientia.mercatus.entity.Order;
import com.scientia.mercatus.entity.OrderStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Optional<Order> findByOrderReference(String orderReference);



    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        select o from Order o where o.id = :orderId
     """)
    Optional<Order> findByIdForUpdate(@Param("orderId") Long orderId);

    Page<Order> findByUser_UserId(Long userId, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
    
        select o from Order o where o.orderReference = :orderReference

    """)
    Optional<Order> findByOrderReferenceForUpdate(@Param("orderReference") String orderReference);

    Optional<Order> findByOrderReferenceAndUser_UserId(String orderRef, Long userId);


    @Query("""
        select o from Order o where o.user.userId = :userId and o.status = :status
    """)
    Page<Order> findByUserIdAndStatus(@Param("userId") Long userId, @Param("status") OrderStatus status, Pageable pageable);

    @Query("""
        select o from Order o  where o.status = :status
    """)
    Page<Order> listAllOrdersByStatus(@Param("status") OrderStatus status, Pageable pageable);

    @Query("""
    select o from Order o where o.status = :status and o.createdAt <= :time
    """)
    List<Order> listAllExpiredOrders(@Param("status") OrderStatus status, Instant time);


}
