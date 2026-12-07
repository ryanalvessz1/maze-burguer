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

public interface PedidoItemRepository extends JpaRepository<PedidoItem, Long> {

    /** Ranking de pratos mais vendidos no periodo. Retorna [pratoId, nome, quantidade, faturamento]. */
    @Query("""
           SELECT i.prato.id, i.prato.nome, SUM(i.quantidade), SUM(i.quantidade * i.precoUnitario)
           FROM PedidoItem i
           WHERE i.pedido.status <> br.unasp.comanda.entity.StatusPedido.CANCELADO
             AND i.pedido.createdAt >= :inicio AND i.pedido.createdAt < :fim
           GROUP BY i.prato.id, i.prato.nome
           ORDER BY SUM(i.quantidade) DESC
           """)
    List<Object[]> topPratos(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim, Pageable pageable);

    /** Quantidade vendida por prato no periodo (para o food cost medio ponderado). */
    @Query("""
           SELECT i.prato.id, SUM(i.quantidade), SUM(i.quantidade * i.precoUnitario)
           FROM PedidoItem i
           WHERE i.pedido.status <> br.unasp.comanda.entity.StatusPedido.CANCELADO
             AND i.pedido.createdAt >= :inicio AND i.pedido.createdAt < :fim
           GROUP BY i.prato.id
           """)
    List<Object[]> vendasPorPrato(@Param("inicio") LocalDateTime inicio, @Param("fim") LocalDateTime fim);
}
