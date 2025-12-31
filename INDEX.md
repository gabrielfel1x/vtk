# Índice de Scripts VTK WASM para Potree

## Scripts Disponíveis

### 1. 🧪 test-vtk-setup.mjs
**Descrição:** Verifica se o ambiente está configurado corretamente
**Uso:** `npm test` ou `node test-vtk-setup.mjs`
**O que faz:**
- Verifica versão do Node.js
- Verifica presença dos arquivos VTK WASM
- Testa importação e inicialização do VTK
- Verifica disponibilidade de classes VTK
- Executa teste funcional simples

**Quando usar:** Sempre antes de começar, ou se algo não estiver funcionando

---

### 2. 🚀 vtk-pipeline-to-potree.mjs
**Descrição:** Pipeline completo VTK WASM com preparação para Potree
**Uso:** `npm run pipeline` ou `node vtk-pipeline-to-potree.mjs`
**O que faz:**
- **Modo PROCEDURAL:** Gera esfera parametrizada
- **Modo PLY_FILE:** Lê arquivo PLY existente
- Aplica filtros: Clean, Smooth, Normals
- Implementa `vtkPolyDataToPotree()` - extração completa de dados
- Salva VTP e PLY

**Configuração:** Edite objeto `CONFIG` no início do script
**Saídas:** `output.vtp`, `output.ply`

**Quando usar:** Pipeline principal para processar geometria e preparar para Potree

---

### 3. 🎨 vtk-pipeline-with-colors.mjs
**Descrição:** Exemplo com cores procedurais
**Uso:** `npm run colors` ou `node vtk-pipeline-with-colors.mjs`
**O que faz:**
- Gera esfera de alta resolução (64x64)
- Adiciona gradiente de cores baseado em altura Z
  - Azul (baixo) → Verde (meio) → Vermelho (alto)
- Aplica pipeline de filtros
- Extrai dados com cores RGB
- Salva arquivos com cores

**Saídas:** `colored-sphere.vtp`, `colored-sphere.ply`

**Quando usar:** Para gerar geometria colorida de teste ou aprender como adicionar cores

---

### 4. 📊 vtk-to-json.mjs
**Descrição:** Exportação de dados VTK para JSON estruturado
**Uso:** `npm run json` ou `node vtk-to-json.mjs`
**O que faz:**
- Gera geometria com cores e normais
- Exporta três formatos JSON:
  1. **vtk-data-full.json:** Dados completos (limitado a 50 pontos)
  2. **vtk-data-summary.json:** Apenas metadados
  3. **potree-format.json:** Formato otimizado para Potree (arrays planos)

**Saídas:** `vtk-data-full.json`, `vtk-data-summary.json`, `potree-format.json`

**Quando usar:** Para debug, visualização web, ou base para conversão Potree customizada

---

### 5. 📦 batch-process.mjs
**Descrição:** Processamento em lote de múltiplos arquivos PLY
**Uso:** `npm run batch` ou `node batch-process.mjs`
**O que faz:**
- Procura todos arquivos `.ply` no diretório
- Aplica mesmo pipeline VTK em cada arquivo
- Salva resultados em `./processed/`:
  - `[nome]-processed.vtp`
  - `[nome]-processed.ply`
  - `[nome]-data.json`
- Gera resumo de processamento

**Configuração:** Edite objeto `BATCH_CONFIG`
**Saídas:** Diretório `processed/` com todos os arquivos processados

**Quando usar:** Processar múltiplos scans/nuvens de pontos de uma vez

---

## Arquivos de Documentação

### 📖 README-PIPELINE.md
Documentação técnica completa do pipeline VTK WASM:
- Características detalhadas
- Estrutura de arquivos
- Configuração avançada
- Função `vtkPolyDataToPotree()` explicada
- Exemplos de integração com Potree
- Troubleshooting

### 🚀 INICIO-RAPIDO.md
Guia rápido de início:
- Passos 1-2-3 para começar
- Exemplos de uso rápido
- Customização básica
- Comandos úteis

### 📋 INDEX.md (este arquivo)
Índice de todos os scripts disponíveis

---

## Arquivos de Suporte

### 📦 package.json
Configuração npm com scripts prontos:
```bash
npm test    # Testa setup
npm run pipeline  # Pipeline principal
npm run colors    # Pipeline com cores
npm run json      # Exportar para JSON
npm run batch     # Processamento em lote
npm run clean     # Limpar arquivos gerados
```

### 📄 input.ply
Arquivo PLY de exemplo (cubo colorido) para testar modo PLY_FILE

---

## Fluxo de Trabalho Recomendado

### Para Iniciantes

```bash
# 1. Verificar setup
npm test

# 2. Testar pipeline básico
npm run pipeline

# 3. Visualizar resultado
paraview output.vtp  # ou abrir output.ply em outro software

# 4. Experimentar com cores
npm run colors
```

### Para Processar Arquivo PLY Próprio

```bash
# 1. Copiar seu arquivo PLY para o diretório
cp /caminho/para/seu/arquivo.ply ./meu-scan.ply

# 2. Editar vtk-pipeline-to-potree.mjs
# Mudar CONFIG.mode para 'PLY_FILE'
# Mudar CONFIG.plyFile.inputPath para 'meu-scan.ply'

# 3. Executar pipeline
npm run pipeline

# 4. Resultados em output.vtp e output.ply
```

### Para Processar Múltiplos Arquivos

```bash
# 1. Copiar todos arquivos PLY para o diretório
cp /caminho/scans/*.ply ./

# 2. Executar processamento em lote
npm run batch

# 3. Resultados em ./processed/
ls -la processed/
```

### Para Preparar Dados para Potree

```bash
# Opção 1: Usar PotreeConverter
npm run colors  # Gera PLY colorido
PotreeConverter colored-sphere.ply -o potree_output

# Opção 2: Usar dados JSON
npm run json  # Gera potree-format.json
# Implementar conversão customizada usando os dados extraídos

# Opção 3: Pipeline customizado
# Editar vtk-pipeline-to-potree.mjs
# Usar dados de vtkPolyDataToPotree() para criar octree
```

---

## Estrutura de Dados Extraídos

Todos os scripts usam a mesma estrutura de dados extraídos:

```javascript
{
  metadata: {
    numPoints: Number,
    numCells: Number,
    bounds: {
      xMin, xMax, yMin, yMax, zMin, zMax
    },
    hasColors: Boolean,
    hasNormals: Boolean,
    hasScalars: Boolean
  },
  points: Float32Array,      // [x,y,z, x,y,z, ...]
  colors: Uint8Array | null, // [r,g,b, r,g,b, ...] 0-255
  normals: Float32Array | null, // [nx,ny,nz, nx,ny,nz, ...]
  scalars: Float32Array | null,
  attributes: {
    'AttrName': {
      data: Float32Array,
      numComponents: Number
    }
  }
}
```

---

## Extensões e Customizações

### Adicionar Novo Filtro VTK

Edite qualquer script e adicione após os filtros existentes:

```javascript
// Exemplo: Decimação de malha
const decimateFilter = vtkModule.vtkDecimatePro.New();
decimateFilter.SetInputData(currentPolyData);
decimateFilter.SetTargetReduction(0.9); // 90% de redução
decimateFilter.Update();
currentPolyData = decimateFilter.GetOutput();
```

### Adicionar Cores Customizadas

```javascript
const colorArray = vtkModule.vtkUnsignedCharArray.New();
colorArray.SetName('RGB');
colorArray.SetNumberOfComponents(3);
colorArray.SetNumberOfTuples(numPoints);

for (let i = 0; i < numPoints; i++) {
  // Lógica customizada de cores
  const r = ...; const g = ...; const b = ...;
  colorArray.SetTuple3(i, r, g, b);
}

polyData.GetPointData().SetScalars(colorArray);
```

### Exportar para Formato Customizado

```javascript
// Usar dados extraídos
const data = vtkPolyDataToPotree(polyData);

// Criar formato customizado
const customFormat = {
  version: '1.0',
  points: Array.from(data.points),
  // ... outros campos
};

writeFileSync('custom-format.json', JSON.stringify(customFormat));
```

---

## Dependências

**Obrigatórias:**
- Node.js >= 16
- Arquivos VTK WASM:
  - `vtkWebAssembly.mjs`
  - `vtkWebAssembly.wasm`

**Opcionais (para visualização):**
- ParaView (para abrir arquivos VTP)
- CloudCompare (para abrir arquivos PLY)
- PotreeConverter (para conversão final)

---

## Comandos Rápidos

```bash
# Setup
npm test

# Pipelines
npm run pipeline    # Principal
npm run colors      # Com cores
npm run json        # Para JSON
npm run batch       # Em lote

# Limpeza
npm run clean

# Visualização (se tiver ParaView instalado)
paraview output.vtp
paraview colored-sphere.vtp
```

---

## Resolução de Problemas

| Problema | Solução |
|----------|---------|
| "Cannot find module vtkWebAssembly.mjs" | Verifique se arquivos .mjs e .wasm estão no diretório |
| "Node version too old" | Instale Node.js v16+ |
| Testes falhando | Execute `npm test` para diagnóstico |
| PLY não encontrado | Verifique caminho em CONFIG.plyFile.inputPath |
| Sem cores no resultado | Adicione cores procedurais ou use arquivo PLY com cores |
| Arquivos muito grandes | Ajuste resolução ou use decimação |

---

## Próximos Passos

1. ✅ Execute `npm test` para verificar setup
2. ✅ Execute `npm run pipeline` para testar
3. ✅ Leia `INICIO-RAPIDO.md` para começar
4. ✅ Leia `README-PIPELINE.md` para detalhes técnicos
5. ✅ Customize scripts para suas necessidades
6. ✅ Integre com pipeline Potree

---

**Versão:** 1.0.0
**Última atualização:** 2025-12-31
