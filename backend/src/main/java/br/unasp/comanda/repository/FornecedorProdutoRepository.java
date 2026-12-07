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

public interface FornecedorProdutoRepository extends JpaRepository<FornecedorProduto, Long> {

    @EntityGraph(attributePaths = {"ingrediente", "fornecedor"})
    Page<FornecedorProduto> findByFornecedorIdAndStatus(Long fornecedorId, StatusRegistro status, Pageable pageable);

    Optional<FornecedorProduto> findByFornecedorIdAndIngredienteId(Long fornecedorId, Long ingredienteId);

    /** Cotacao comparativa (RF-023): todos os fornecedores ativos que vendem o ingrediente. */
    @EntityGraph(attributePaths = {"fornecedor", "ingrediente"})
    @Query("""
           SELECT fp FROM FornecedorProduto fp
           WHERE fp.ingrediente.id = :ingredienteId
             AND fp.status = br.unasp.comanda.entity.StatusRegistro.ATIVO
             AND fp.fornecedor.status = br.unasp.comanda.entity.StatusRegistro.ATIVO
           ORDER BY fp.preco ASC
           """)
    List<FornecedorProduto> findCotacao(@Param("ingredienteId") Long ingredienteId);
}
