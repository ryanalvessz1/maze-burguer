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

public interface PratoRepository extends JpaRepository<Prato, Long>, JpaSpecificationExecutor<Prato> {

    /** Cardapio publico: so pratos ATIVOS (RN09), opcionalmente filtrando categoria. */
    @EntityGraph(attributePaths = "categoria")
    @Query("""
           SELECT p FROM Prato p
           WHERE p.status = br.unasp.comanda.entity.StatusPrato.ATIVO
             AND p.categoria.status = br.unasp.comanda.entity.StatusRegistro.ATIVO
             AND (:categoriaId IS NULL OR p.categoria.id = :categoriaId)
           """)
    Page<Prato> findCardapio(@Param("categoriaId") Long categoriaId, Pageable pageable);

    @EntityGraph(attributePaths = "categoria")
    Optional<Prato> findWithCategoriaById(Long id);
}
