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
@Table(name = "prato")
@Getter @Setter
public class Prato {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id")
    private Categoria categoria;
    private String nome;
    @Column(columnDefinition = "TEXT")
    private String descricao;
    @Column(name = "foto_url")
    private String fotoUrl;
    @Column(name = "preco_venda")
    private BigDecimal precoVenda;
    @Column(name = "tempo_preparo_min")
    private Integer tempoPreparoMin;
    @Enumerated(EnumType.STRING)
    private StatusPrato status = StatusPrato.INATIVO;
    @OneToOne(mappedBy = "prato", fetch = FetchType.LAZY)
    private FichaTecnica fichaTecnica;
    @CreationTimestamp @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
