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

public interface FichaTecnicaRepository extends JpaRepository<FichaTecnica, Long> {

    @EntityGraph(attributePaths = {"itens", "itens.ingrediente"})
    Optional<FichaTecnica> findByPratoId(Long pratoId);

    @EntityGraph(attributePaths = {"itens", "itens.ingrediente"})
    List<FichaTecnica> findByPratoIdIn(Collection<Long> pratoIds);

    boolean existsByPratoId(Long pratoId);
}
