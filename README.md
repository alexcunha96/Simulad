# Mercato — Simulador de E-Commerce

Um simulador completo de gestão de comércio eletrónico construído com **React**, **TypeScript** e **Tailwind CSS**. Começa numa pequena garagem com capital limitado e faz crescer a tua própria loja online até liderares o mercado europeu, venderes veículos elétricos, criares produtos de marca própria e adquirires os teus concorrentes.

## Funcionalidades Principais

- **Fornecedores, Mobilidade Elétrica & Velocidade de Entrega**: 28 produtos em 5 categorias (Eletrónica, Mobilidade Elétrica com trotinetes, motas e carros elétricos, Moda, Casa Inteligente e Desporto), 5 níveis de upgrade de velocidade de entrega de fornecedores (de 4 dias até entrega no próprio turno ou imediata) e **Laboratório de Marca Própria**.
- **Relógio em Tempo Real & Horário de Trabalho**: Relógio configurável durante o expediente com compras aleatórias em tempo real influenciadas pelo horário, ranking nacional, campanhas e eventos — com avanço de dia 100% manual.
- **Armazém, Transportadoras & Expansão Internacional**: 5 níveis de expansão, equipamentos de automação e **Software WMS com Auto-Reposição**, contratos de transportadoras e abertura de mercados europeus (*Espanha, França, Alemanha e Resto da Europa*).
- **A Minha Loja Online (com Pré-visualização Real)**: Personaliza nome, slogan, domínio, cor da marca e portes grátis. Ajusta preços, ativa **Promoções Flash (-20%)** e visualiza a loja como um cliente real.
- **Publicidade (TV, Rádio, Redes Sociais), Email Marketing & Cupões**: 9 formatos de media paga, email marketing e códigos de desconto promocionais.
- **Concorrentes, Finanças & Extrato de Movimentos**: Ranking nacional, aquisições (M&A), decisões de CEO, extrato detalhado de tesouraria, investidores (*Angel, Seed, Série A*), empréstimos e IRC mensal.

## Publicar no GitHub Pages (Importante)

Como este projeto usa **React + TypeScript + Vite**, o GitHub Pages não consegue abrir o código-fonte diretamente a partir da branch `main` (fica uma página em branco). O repositório já inclui um workflow automático em `.github/workflows/deploy.yml` para compilar e publicar o jogo:

1. Envia todos os ficheiros para o teu repositório no GitHub (incluindo a pasta `.github/workflows/deploy.yml`).
2. No GitHub, abre **Settings → Pages**.
3. Em **Build and deployment → Source**, escolhe **GitHub Actions** (em vez de *Deploy from a branch*).
4. Aguarda ~1 minuto no separador **Actions** até o workflow **Deploy to GitHub Pages** ficar verde — o link do jogo ficará logo funcional.

## Executar Localmente

```bash
npm install
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
```
