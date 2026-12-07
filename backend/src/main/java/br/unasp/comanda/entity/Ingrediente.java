package br.unasp.comanda.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ingrediente")
@Getter @Setter
public class Ingrediente {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String nome;
    private String sku;
    @Enumerated(EnumType.STRING)
    @Column(name = "unidade_padrao")
    private Unidade unidadePadrao;
    @Column(name = "estoque_minimo")
    private BigDecimal estoqueMinimo = BigDecimal.ZERO;
    @Column(name = "custo_unitario")
    private BigDecimal custoUnitario = BigDecimal.ZERO;
    @Enumerated(EnumType.STRING)
    private StatusRegistro status = StatusRegistro.ATIVO;
    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
