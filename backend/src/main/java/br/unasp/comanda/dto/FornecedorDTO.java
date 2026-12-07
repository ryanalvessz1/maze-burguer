package br.unasp.comanda.dto;

import br.unasp.comanda.entity.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import br.unasp.comanda.validation.CnpjValido;

public final class FornecedorDTO {
    private FornecedorDTO() {}

    public record Request(
            @NotBlank(message = "Informe a razao social") @Size(max = 160) String razaoSocial,
            @NotBlank(message = "Informe o CNPJ") @CnpjValido String cnpj,   // RN07
            @Size(max = 20) String telefone,
            @Email(message = "Email invalido") @Size(max = 160) String email,
            @Size(max = 255) String categorias,
            StatusRegistro status) {}

    public record Response(Long id, String razaoSocial, String cnpj, String telefone, String email,
                           String categorias, StatusRegistro status, LocalDateTime createdAt) {
        public static Response de(Fornecedor f) {
            return new Response(f.getId(), f.getRazaoSocial(), f.getCnpj(), f.getTelefone(), f.getEmail(),
                    f.getCategorias(), f.getStatus(), f.getCreatedAt());
        }
    }

    /** Item do catalogo: "esse fornecedor vende alface a R$ 0,012/g" (RF-022). */
    public record ProdutoRequest(
            @NotNull(message = "Informe o ingrediente") Long ingredienteId,
            @NotNull(message = "Informe o preco") @DecimalMin(value = "0.0001", message = "O preco deve ser maior que zero") BigDecimal preco,
            @NotNull(message = "Informe a unidade de venda") Unidade unidadeVenda) {}

    public record ProdutoResponse(Long id, Long fornecedorId, String fornecedorNome, Long ingredienteId,
                                  String ingredienteNome, Unidade unidadePadrao, BigDecimal preco, Unidade unidadeVenda,
                                  StatusRegistro status) {
        public static ProdutoResponse de(FornecedorProduto p) {
            return new ProdutoResponse(p.getId(), p.getFornecedor().getId(), p.getFornecedor().getRazaoSocial(),
                    p.getIngrediente().getId(), p.getIngrediente().getNome(), p.getIngrediente().getUnidadePadrao(),
                    p.getPreco(), p.getUnidadeVenda(), p.getStatus());
        }
    }

    /** Cotacao comparativa (RF-023). Precos normalizados para a unidade padrao do ingrediente. */
    public record CotacaoResponse(Long ingredienteId, String ingredienteNome, Unidade unidadePadrao,
                                  BigDecimal custoAtual, List<OfertaResponse> ofertas) {}

    public record OfertaResponse(Long fornecedorId, String fornecedorNome, BigDecimal preco, Unidade unidadeVenda,
                                 BigDecimal precoNaUnidadePadrao, BigDecimal diferencaPercentual, boolean melhorPreco) {}

    /** Ponto do grafico de evolucao de precos (RF-026). */
    public record PrecoHistoricoResponse(Long fornecedorId, String fornecedorNome, BigDecimal preco, LocalDateTime data) {}
}
