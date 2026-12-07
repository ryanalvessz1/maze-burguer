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

public interface EstoqueMovimentacaoRepository extends JpaRepository<EstoqueMovimentacao, Long>,
        JpaSpecificationExecutor<EstoqueMovimentacao> {

    /**
     * Saldo em tempo real (RF-031): soma das entradas/estornos menos soma das saidas.
     * Retorna [ingredienteId, saldo].
     */
    @Query("""
           SELECT m.ingrediente.id,
                  SUM(CASE WHEN m.tipo = br.unasp.comanda.entity.TipoMovimentacao.SAIDA
                           THEN -m.quantidade ELSE m.quantidade END)
           FROM EstoqueMovimentacao m
           GROUP BY m.ingrediente.id
           """)
    List<Object[]> saldoTodos();

    @Query("""
           SELECT COALESCE(SUM(CASE WHEN m.tipo = br.unasp.comanda.entity.TipoMovimentacao.SAIDA
                                    THEN -m.quantidade ELSE m.quantidade END), 0)
           FROM EstoqueMovimentacao m
           WHERE m.ingrediente.id = :ingredienteId
           """)
    BigDecimal saldo(@Param("ingredienteId") Long ingredienteId);

    @EntityGraph(attributePaths = "ingrediente")
    List<EstoqueMovimentacao> findByPedidoIdAndTipo(Long pedidoId, TipoMovimentacao tipo);
}
