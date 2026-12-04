# Abastece & Ganha — sistema de design

Direção aprovada: **Calor Shopee**. Interface clara e precisa, com o laranja Shopee como assinatura e um único bloco preenchido por tela (a melhor recompensa).

Regra de ouro: a lógica comercial (tabela de créditos, faixas, limite por modelo, ordem de sugestão, leitura e geração de planilhas) fica no bloco "LÓGICA COMERCIAL" do `index.html` e em `motor.js`. Mudança de visual mexe só no CSS e no bloco "INTERFACE".

## Paleta

| Token | Valor | Uso |
|---|---|---|
| `--accent` | `#EE4D2D` | Botão principal, faixa selecionada, barra de progresso, melhor recompensa |
| `--accent-hover` | `#D94325` | Hover do principal; texto laranja pequeno (contraste melhor que o `--accent`) |
| `--accent-soft` | `#FFF0EA` | Fundo de seleção, próxima recompensa, linha atingida |
| `--accent-line` | `#FFD5C7` | Borda de áreas em laranja suave |
| `--page` | `#F7F8FA` | Fundo. No topo, um degradê de `#FFE9E0` até o fundo em 280px |
| `--card` | `#FFFFFF` | Cartões, sempre sólidos |
| `--ink` | `#252A31` | Texto principal |
| `--muted` | `#737B86` | Texto de apoio |
| `--line` | `#E8EAED` | Bordas |
| `--ok` | `#159B68` | Faixa atingida, planilha processada, ganho |
| `--warn` | `#E7A23B` (texto `#8A5A0B`) | Depende de nomeação, meta não atingida pelos nomeados |
| `--danger` | `#D94A4A` (texto `#B23232`) | Arquivo errado, falha de leitura |
| `--t1` `--t2` `--t3` | `#FFE3D8` `#FFB9A3` `#EE4D2D` | Faixas 1, 2 e 3: tira no topo do cartão, segmentos da barra, legenda |

Cor nunca é o único sinal: status vem com ícone e texto ("Atingida", "Faltam 691 un.", "Depende de nomeação").

## Tipografia

Inter, com números tabulares em toda a página.

| Papel | Tamanho / peso |
|---|---|
| Título do produto | 28px / 700 |
| Título de seção do painel | 18px / 700 |
| Indicadores (KPI, crédito da faixa) | 30–34px / 700 |
| Crédito do cálculo rápido | 40px / 700 |
| Corpo | 14px / 400 |
| Apoio e rótulos | 12–13px / 500–600 |

Rótulos de seção em maiúsculas com `letter-spacing: .04em`, só nos títulos de bloco.

## Espaço, bordas e sombra

- Escala: 4, 8, 12, 16, 20, 24, 32.
- Raio: 12px em cartões, 10px em controles, 6px em chips.
- Sombra de cartão quase nula (`--sh-card`); sombra composta (`--sh-float`) só no que flutua.

## Materiais

**Sólido** é o padrão: cartões, listas de produtos, tabela do cálculo rápido e indicadores.

**Vidro** (`.glass`) só em camadas que flutuam sobre conteúdo que rola por trás:
- barra de ações (Copiar explicação, Copiar cenário, PDF, Baixar Excel), fixa no canto superior direito e no rodapé em telas estreitas;
- avisos flutuantes.

Receita: branco a 64%, desfoque de 18px com saturação 1.6, borda branca a 90%, brilho interno no topo, sombra composta. Sem suporte a desfoque, cai para branco a 96%.

Não usar vidro em cartões, listas, tabelas ou indicadores.

## Componentes

- **Botão principal** (`.btn.p`, `.gb.pri`): degradê laranja curto, brilho interno no topo, hover mais escuro, compressão de 2–3% ao clicar. Um por contexto.
- **Botão secundário** (`.btn`): branco com borda.
- **Botão de vidro** (`.gb`): dentro da barra de ações.
- **Estados de botão**: normal, hover, pressionado, foco (anel laranja de 2px), desativado (45%), carregando (`aria-busy`, ícone vira giro).
- **Indicador** (`.kpi`): rótulo, número, linha de apoio.
- **Cartão de passo** (`.step`): nomeação e envio; situação à esquerda, ação à direita.
- **Cartão de faixa** (`.tier`): cabeçalho clicável com seletor, crédito, contagem; lista de produtos. Estados: normal, hover, selecionado (anel laranja e fundo suave), melhor recompensa (cabeçalho preenchido, só a Faixa 3), depende de nomeação (chip de atenção).
- **Linha de produto** (`details.g`): expande para os modelos, com chips de curva, urgência e "A nomear". Barra lateral e "+" marcam o que entra ou aumenta em relação à faixa anterior.
- **Comparação** (`.cmp`): unidades, produtos, modelos, crédito e valor por unidade da faixa selecionada em relação à anterior.
- **Barra de faixas** (`.bar`): segmentos nas cores das faixas; o que está além da faixa selecionada fica esmaecido.
- **Área de upload** (`.drop`): arrastar ou escolher; estados de arrasto, leitura e erro.
- **Campos**: rótulo sempre visível, milhar no padrão brasileiro, controle deslizante como complemento do campo de envio.
- **Aviso flutuante** (`.toast`): confirmação por 2,6s; erro por 6,5s.
- **Ícones**: um único conjunto, traço de 1.7, embutido no `index.html` (`PATH`).

## Movimento

| Token | Duração | Uso |
|---|---|---|
| `--d-micro` | 140ms | Pressionar botão, seletor da faixa |
| `--d-hover` | 170ms | Hover, foco de campo |
| `--d-expand` | 220ms | Abrir produto, sair do aviso |
| `--d-ctx` | 260ms | Trocar de faixa, barra, número do crédito, entrar do aviso |

Curvas: `--e-out` para entradas e respostas, `--e-inout` para saídas, `--e-press` para compressão. Só `transform` e `opacity` são animados, além de cor e sombra. `prefers-reduced-motion` desliga tudo.

O número do crédito só anima quando o valor muda, não a cada tecla.

## Regras de uso

1. Laranja preenchido: botão principal e o cabeçalho da melhor recompensa. Nada mais.
2. Um botão principal por contexto.
3. Vidro só no que flutua.
4. Nenhum dado é escrito à mão na tela; tudo vem das funções de cálculo.
5. Texto de interface em português direto, sem jargão interno além de curva e urgência.
6. Rodapé: "Criado por Gabriella Bejo".
