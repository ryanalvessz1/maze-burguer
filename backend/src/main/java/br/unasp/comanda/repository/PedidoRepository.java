package br.unasp.comanda.repository;

import br.unasp.comanda.entity.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PedidoRepository extends JpaRepository<Pedido, Long>, JpaSpecificationExecutor<Pedido> {

    Page<Pedido> findByClienteId(Long clienteId, Pageable pageable);

    // ---------- Consultas do Dashboard (RF-034 / RF-037) ----------

    @Query("""
           SELECT COALESCE(SUM(p.valorTotal), 0) FROM Pedido p
           WHERE p.status <> br.unasp.comanda.entity.StatusPedido.CANCELADO
             AND p.createdAt >= :inicio AND p.createdAt < :fim
           """)
    BigDecimal somarFaturamento(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);

    @Query("""
           SELECT COUNT(p) FROM Pedido p
           WHERE p.status <> br.unasp.comanda.entity.StatusPedido.CANCELADO
             AND p.createdAt >= :inicio AND p.createdAt < :fim
           """)
    long contarPedidos(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);

    long countByStatusIn(Collection<StatusPedido> status);

    /** Faturamento agrupado por dia (grafico de linha). Retorna [data, faturamento, qtdPedidos]. */
    @Query(value = """
           SELECT CAST(created_at AS DATE) AS dia, SUM(valor_total) AS faturamento, COUNT(*) AS pedidos
           FROM pedido
           WHERE status <> 'CANCELADO' AND created_at >= :inicio AND created_at < :fim
           GROUP BY CAST(created_at AS DATE)
           ORDER BY dia
           """, nativeQuery = true)
    List<Object[]> vendasPorDia(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);
}
