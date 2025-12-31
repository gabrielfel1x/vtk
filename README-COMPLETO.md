# 📘 README COMPLETO - Pipeline VTK WebAssembly para Preparação de Dados Potree

## 🎯 O Que É Este Projeto?

Este é um **projeto de processamento de geometria 3D e nuvens de pontos** que utiliza a biblioteca **VTK (Visualization Toolkit)** compilada para **WebAssembly**, permitindo executar processamento 3D avançado diretamente em **JavaScript/Node.js** sem precisar de C++ ou compilação.

### 🔥 Em Poucas Palavras

O projeto permite:
1. **Processar arquivos PLY** (nuvens de pontos 3D)
2. **Gerar geometria procedural** (esferas, formas 3D)
3. **Aplicar filtros 3D avançados** (limpeza, suavização, cálculo de normais)
4. **Exportar dados** em múltiplos formatos (VTP, PLY, JSON)
5. **Preparar dados** para visualização em Potree (visualizador de nuvens de pontos)

### 🎨 Por Que Isso É Útil?

- **Processar scans 3D** (LIDAR, fotogrametria)
- **Limpar e otimizar** nuvens de pontos
- **Preparar dados** para visualizadores web como Potree
- **Converter formatos** 3D
- **Processar em lote** múltiplos arquivos
- **Fazer tudo isso em JavaScript**, sem compilar C++!

---

## 🏗️ Arquitetura e Tecnologias

### VTK (Visualization Toolkit)

**VTK** é uma biblioteca C++ de código aberto para:
- Processamento de dados 3D
- Visualização científica
- Análise de geometria
- Manipulação de malhas e nuvens de pontos

Tradicionalmente, você precisaria:
1. Escrever código em C++
2. Compilar com CMake
3. Gerenciar dependências complexas

### WebAssembly (WASM)

Este projeto usa **VTK compilado para WebAssembly**, que permite:
- Executar código C++ diretamente em JavaScript
- Sem necessidade de compilação
- Mesma performance do C++ nativo
- Rodar em Node.js ou navegador

### Potree

**Potree** é um visualizador WebGL para grandes nuvens de pontos:
- Usado para visualizar scans LIDAR
- Suporta milhões/bilhões de pontos
- Renderização eficiente no navegador
- Requer dados em formato específico

Este projeto **prepara os dados** para serem usados com Potree.

---

## 📂 Estrutura do Projeto

```
vtk-9.5.20251004-wasm64-emscripten/
│
├── 🔧 ARQUIVOS BINÁRIOS VTK WASM
│   ├── vtkWebAssembly.mjs      # Módulo JavaScript do VTK
│   └── vtkWebAssembly.wasm     # Binário WebAssembly do VTK
│
├── 🚀 SCRIPTS PRINCIPAIS
│   ├── vtk-pipeline-to-potree.mjs      # Pipeline principal completo
│   ├── vtk-pipeline-with-colors.mjs    # Exemplo com cores procedurais
│   ├── vtk-to-json.mjs                 # Exportação para JSON
│   ├── batch-process.mjs               # Processamento em lote
│   └── test-vtk-setup.mjs              # Teste de ambiente
│
├── 📚 DOCUMENTAÇÃO
│   ├── README-COMPLETO.md              # Este arquivo!
│   ├── README-PIPELINE.md              # Documentação técnica detalhada
│   ├── INDEX.md                        # Índice de todos os scripts
│   ├── INICIO-RAPIDO.md                # Guia rápido de início
│   └── LEIA-ME.txt                     # Resumo em texto puro
│
├── ⚙️ CONFIGURAÇÃO
│   └── package.json                    # Scripts npm e metadados
│
└── 🌐 TEMPLATES
    └── viewer-template.html            # Template de visualizador web
```

---

## 🔬 O Que Cada Script Faz?

### 1. 🧪 `test-vtk-setup.mjs`

**Propósito:** Verificar se o ambiente está configurado corretamente.

**O que faz:**
- ✅ Verifica versão do Node.js (precisa ser ≥ v16)
- ✅ Verifica se arquivos VTK WASM existem
- ✅ Testa importação e inicialização do VTK
- ✅ Verifica classes VTK disponíveis
- ✅ Executa teste funcional (cria uma esfera)

**Quando usar:** Sempre antes de começar, ou se algo não estiver funcionando.

**Como rodar:**
```bash
npm test
# ou
node test-vtk-setup.mjs
```

**Saída esperada:**
```
======================================================================
TESTE DE SETUP VTK WASM
======================================================================

[1/5] Verificando versão do Node.js...
      ✓ Node.js v20.x.x (OK)

[2/5] Verificando arquivos VTK WASM...
      ✓ vtkWebAssembly.mjs encontrado
      ✓ vtkWebAssembly.wasm encontrado

[3/5] Testando importação do módulo VTK...
      ✓ VTK WASM inicializado com sucesso

[4/5] Verificando classes VTK disponíveis...
      ✓ Todas as classes necessárias estão disponíveis

[5/5] Teste funcional...
      ✓ Esfera gerada com sucesso: 386 pontos

✓ TODOS OS TESTES PASSARAM!
```

---

### 2. 🚀 `vtk-pipeline-to-potree.mjs` ⭐ **PRINCIPAL**

**Propósito:** Pipeline completo de processamento 3D com preparação para Potree.

**O que faz:**

#### 🔄 Pipeline Completo:

```
ENTRADA
  ↓
[Modo PROCEDURAL: gera esfera] OU [Modo PLY_FILE: lê arquivo .ply]
  ↓
[vtkCleanPolyData] → Remove pontos duplicados e células degeneradas
  ↓
[vtkSmoothPolyDataFilter] → Suaviza a geometria
  ↓
[vtkPolyDataNormals] → Calcula vetores normais
  ↓
[Extração de dados] → Converte para estruturas JavaScript
  ↓
[Salvamento] → VTP (formato VTK XML) + PLY (nuvem de pontos)
  ↓
SAÍDA: output.vtp, output.ply
```

#### 📋 Modos de Operação:

**Modo PROCEDURAL:**
- Gera geometria parametrizada (esfera)
- Útil para testes e exemplos
- Configurável: resolução, raio

**Modo PLY_FILE:**
- Lê arquivo PLY existente
- Processa nuvens de pontos reais
- Útil para scans LIDAR, fotogrametria

#### ⚙️ Configuração:

```javascript
const CONFIG = {
  // Escolha o modo
  mode: 'PROCEDURAL',  // ou 'PLY_FILE'

  // Parâmetros da esfera (modo PROCEDURAL)
  procedural: {
    resolution: 32,  // Mais alto = mais detalhado
    radius: 1.0      // Tamanho
  },

  // Arquivo PLY (modo PLY_FILE)
  plyFile: {
    inputPath: 'input.ply',  // Seu arquivo aqui
    virtualPath: '/input.ply'
  },

  // Filtros
  filters: {
    enableClean: true,              // Limpeza
    enableSmooth: true,             // Suavização
    enableNormals: true,            // Cálculo de normais
    smoothIterations: 20,           // Quantas passadas de suavização
    smoothRelaxationFactor: 0.1     // Intensidade da suavização (0-1)
  },

  // Saídas
  output: {
    vtpFile: 'output.vtp',   // Arquivo VTP
    plyFile: 'output.ply',   // Arquivo PLY
    enablePLY: true          // Habilitar salvamento PLY
  }
};
```

#### 🎯 Como usar:

**Para processar geometria procedural:**
```bash
# Edite o arquivo e configure mode: 'PROCEDURAL'
npm run pipeline
```

**Para processar arquivo PLY:**
```bash
# 1. Edite o arquivo e configure:
#    - mode: 'PLY_FILE'
#    - plyFile.inputPath: 'seu-arquivo.ply'
# 2. Execute:
npm run pipeline
```

#### 📊 Saída:

```
================================================================================
VTK WebAssembly Pipeline - Preparação de Dados para Potree
================================================================================

[1/7] Inicializando módulo VTK WebAssembly...
      ✓ VTK WASM inicializado com sucesso

[2/7] Gerando geometria procedural (esfera)...
      ✓ Esfera gerada: 1026 pontos, 2048 células

[3/7] Aplicando pipeline de filtros VTK...
      → Aplicando vtkCleanPolyData...
        Resultado: 1026 pontos, 2048 células
      → Aplicando vtkSmoothPolyDataFilter (20 iterações)...
        Resultado: 1026 pontos, 2048 células
      → Aplicando vtkPolyDataNormals...
        Resultado: 1026 pontos, 2048 células

[4/7] Extraindo dados para estrutura JavaScript...
      ✓ Metadados: 1026 pontos, bounds calculados
      ✓ Pontos extraídos: Float32Array (3078 elementos)
      ✓ Normais extraídas: Float32Array (3078 elementos)

[5/7] Salvando em formato VTP...
      ✓ Arquivo VTP salvo: output.vtp (125.4 KB)

[6/7] Salvando em formato PLY...
      ✓ Arquivo PLY salvo: output.ply (89.2 KB)

[7/7] Pipeline concluído!
```

---

### 3. 🎨 `vtk-pipeline-with-colors.mjs`

**Propósito:** Exemplo de como adicionar cores procedurais à geometria.

**O que faz:**
1. Gera esfera de alta resolução (64x64)
2. Adiciona **gradiente de cores baseado em altura (Z)**:
   - **Azul** = partes baixas (Z negativo)
   - **Verde** = meio (Z próximo de 0)
   - **Vermelho** = partes altas (Z positivo)
3. Aplica filtros VTK
4. Salva com cores preservadas

**Como rodar:**
```bash
npm run colors
```

**Saída:**
- `colored-sphere.vtp` - Esfera colorida em VTP
- `colored-sphere.ply` - Esfera colorida em PLY

**Código de colorização:**
```javascript
// Para cada ponto
const z = point[2];  // Coordenada Z
const normalized = (z + radius) / (2 * radius);  // Normaliza para 0-1

if (normalized < 0.5) {
  // Gradiente Azul → Verde
  r = 0;
  g = Math.floor(normalized * 2 * 255);
  b = Math.floor((1 - normalized * 2) * 255);
} else {
  // Gradiente Verde → Vermelho
  r = Math.floor((normalized - 0.5) * 2 * 255);
  g = Math.floor((1 - (normalized - 0.5) * 2) * 255);
  b = 0;
}
```

**Por que isso é útil?**
- Visualização de elevação
- Mapeamento de temperatura
- Qualquer atributo escalar → cor

---

### 4. 📊 `vtk-to-json.mjs`

**Propósito:** Exportar dados VTK para formato JSON estruturado.

**O que faz:**
1. Gera geometria com cores e normais
2. Exporta **três arquivos JSON**:

**vtk-data-full.json** - Dados completos (limitado a 50 pontos):
```json
{
  "metadata": {
    "type": "PolyData",
    "numPoints": 258,
    "numCells": 512
  },
  "bounds": {
    "x": { "min": -10, "max": 10, "range": 20 },
    "y": { "min": -10, "max": 10, "range": 20 },
    "z": { "min": -10, "max": 10, "range": 20 }
  },
  "points": {
    "data": [
      { "x": 0, "y": -10, "z": 0 },
      { "x": 3.82, "y": -9.23, "z": 0 },
      ...
    ]
  },
  "pointData": {
    "arrays": [
      {
        "name": "RGB",
        "components": 3,
        "data": [
          { "r": 128, "g": 0, "b": 128 },
          ...
        ]
      },
      {
        "name": "Normals",
        "components": 3,
        "data": [
          { "x": 0, "y": -1, "z": 0 },
          ...
        ]
      }
    ]
  }
}
```

**vtk-data-summary.json** - Apenas metadados:
```json
{
  "metadata": {
    "numPoints": 258,
    "numCells": 512
  },
  "bounds": { ... },
  "pointData": {
    "arrays": [
      { "name": "RGB", "components": 3, "range": [0, 255] },
      { "name": "Normals", "components": 3, "range": [-1, 1] }
    ]
  }
}
```

**potree-format.json** - Formato otimizado para Potree (arrays planos):
```json
{
  "version": "1.0",
  "numPoints": 258,
  "bounds": { ... },
  "positions": [0, -10, 0, 3.82, -9.23, 0, ...],
  "colors": [128, 0, 128, 135, 15, 105, ...],
  "normals": [0, -1, 0, 0.38, -0.92, 0, ...]
}
```

**Como rodar:**
```bash
npm run json
```

**Por que isso é útil?**
- **Debug**: Inspecionar dados processados
- **Visualizadores web**: Carregar em Three.js, Babylon.js
- **Integração**: Base para conversão customizada para Potree

---

### 5. 📦 `batch-process.mjs`

**Propósito:** Processar múltiplos arquivos PLY de uma vez.

**O que faz:**
1. Procura **todos arquivos .ply** no diretório
2. Para cada arquivo:
   - Aplica pipeline VTK completo
   - Salva em `./processed/`:
     - `[nome]-processed.vtp`
     - `[nome]-processed.ply`
     - `[nome]-data.json`
3. Gera resumo de processamento

**Como rodar:**
```bash
# Coloque vários arquivos .ply no diretório
npm run batch
```

**Saída:**
```
================================================================================
PROCESSAMENTO EM LOTE - VTK WASM
================================================================================

Procurando arquivos PLY em: ./
✓ Encontrados 3 arquivo(s) PLY:

  1. scan-001.ply
  2. scan-002.ply
  3. scan-003.ply

Processando 1/3: scan-001.ply
  ✓ PLY carregado: 12,453 pontos, 24,890 células
  ✓ Filtros aplicados
  ✓ Salvando arquivos...
    → processed/scan-001-processed.vtp (1.2 MB)
    → processed/scan-001-processed.ply (890 KB)
    → processed/scan-001-data.json (15 KB)

Processando 2/3: scan-002.ply
  ...

================================================================================
RESUMO DO PROCESSAMENTO
================================================================================

Total de arquivos processados: 3
Arquivos com sucesso: 3
Arquivos com erro: 0

Diretório de saída: ./processed
```

**Configuração:**
```javascript
const BATCH_CONFIG = {
  inputDir: './',              // Onde procurar arquivos PLY
  inputPattern: /\.ply$/i,     // Padrão de busca
  outputDir: './processed',    // Onde salvar

  filters: {
    enableClean: true,
    enableSmooth: true,
    enableNormals: true,
    smoothIterations: 15,
    smoothRelaxationFactor: 0.1
  },

  output: {
    saveVTP: true,
    savePLY: true,
    saveJSON: true
  }
};
```

**Por que isso é útil?**
- Processar múltiplos scans LIDAR
- Pipeline automatizado
- Preparar lote de dados para Potree

---

## 🛠️ Como Funciona Tecnicamente?

### Inicialização do VTK WASM

```javascript
import { vtk } from './vtkWebAssembly.mjs';

// Inicializa o módulo WebAssembly (assíncrono)
const vtkModule = await vtk();

// Agora você tem acesso a todas as classes VTK
const sphere = vtkModule.vtkSphereSource.New();
```

### Sistema de Arquivos Virtual (Emscripten)

O VTK WASM roda em um filesystem virtual. Para ler arquivos:

```javascript
import { readFileSync } from 'fs';

// 1. Ler do disco real (Node.js)
const plyData = readFileSync('input.ply');

// 2. Escrever no filesystem virtual do WASM
vtkModule.FS.writeFile('/input.ply', plyData);

// 3. Agora o VTK pode ler
const reader = vtkModule.vtkPLYReader.New();
reader.SetFileName('/input.ply');
reader.Update();
```

### Pipeline de Filtros VTK

```javascript
// Criar fonte de dados
const sphere = vtkModule.vtkSphereSource.New();
sphere.Update();
let polyData = sphere.GetOutput();

// Filtro 1: Limpeza
const cleanFilter = vtkModule.vtkCleanPolyData.New();
cleanFilter.SetInputData(polyData);
cleanFilter.Update();
polyData = cleanFilter.GetOutput();

// Filtro 2: Suavização
const smoothFilter = vtkModule.vtkSmoothPolyDataFilter.New();
smoothFilter.SetInputData(polyData);
smoothFilter.SetNumberOfIterations(20);
smoothFilter.Update();
polyData = smoothFilter.GetOutput();

// Filtro 3: Normais
const normalsFilter = vtkModule.vtkPolyDataNormals.New();
normalsFilter.SetInputData(polyData);
normalsFilter.Update();
polyData = normalsFilter.GetOutput();
```

### Extração de Dados

A função `vtkPolyDataToPotree()` extrai dados do formato VTK para JavaScript:

```javascript
function vtkPolyDataToPotree(polyData) {
  const numPoints = polyData.GetNumberOfPoints();
  
  // Criar arrays tipados
  const positions = new Float32Array(numPoints * 3);
  const colors = new Uint8Array(numPoints * 3);
  const normals = new Float32Array(numPoints * 3);
  
  // Arrays temporários para leitura
  const point = [0, 0, 0];
  const color = [0, 0, 0];
  const normal = [0, 0, 0];
  
  // Obter referências aos dados
  const pointData = polyData.GetPointData();
  const colorArray = pointData.GetScalars();  // RGB
  const normalArray = pointData.GetNormals();
  
  // Extrair cada ponto
  for (let i = 0; i < numPoints; i++) {
    // Posição
    polyData.GetPoint(i, point);
    positions[i * 3 + 0] = point[0];
    positions[i * 3 + 1] = point[1];
    positions[i * 3 + 2] = point[2];
    
    // Cor (se disponível)
    if (colorArray) {
      colorArray.GetTuple(i, color);
      colors[i * 3 + 0] = color[0];
      colors[i * 3 + 1] = color[1];
      colors[i * 3 + 2] = color[2];
    }
    
    // Normal (se disponível)
    if (normalArray) {
      normalArray.GetTuple(i, normal);
      normals[i * 3 + 0] = normal[0];
      normals[i * 3 + 1] = normal[1];
      normals[i * 3 + 2] = normal[2];
    }
  }
  
  return {
    metadata: { numPoints, bounds: polyData.GetBounds() },
    positions,
    colors,
    normals
  };
}
```

### Salvamento de Arquivos

**VTP (VTK XML PolyData):**
```javascript
const vtpWriter = vtkModule.vtkXMLPolyDataWriter.New();
vtpWriter.SetInputData(polyData);
vtpWriter.SetFileName('/output.vtp');
vtpWriter.Write();

// Ler do filesystem virtual e salvar no disco real
const vtpData = vtkModule.FS.readFile('/output.vtp');
writeFileSync('output.vtp', vtpData);
```

**PLY (Polygon File Format):**
```javascript
const plyWriter = vtkModule.vtkPLYWriter.New();
plyWriter.SetInputData(polyData);
plyWriter.SetFileName('/output.ply');
plyWriter.SetFileTypeToBinary();  // Binário é mais eficiente
plyWriter.Write();

const plyData = vtkModule.FS.readFile('/output.ply');
writeFileSync('output.ply', plyData);
```

---

## 📖 Formatos de Arquivo

### PLY (Polygon File Format)

**O que é:** Formato de nuvem de pontos/malha 3D criado pela Stanford University.

**Estrutura:**
```
ply
format binary_little_endian 1.0
comment Created by VTK
element vertex 1026
property float x
property float y
property float z
property uchar red
property uchar green
property uchar blue
property float nx
property float ny
property float nz
element face 2048
property list uchar int vertex_indices
end_header
[dados binários...]
```

**Usado por:**
- CloudCompare
- MeshLab
- Potree (com conversão)

### VTP (VTK XML PolyData)

**O que é:** Formato XML do VTK para dados poligonais.

**Estrutura:**
```xml
<?xml version="1.0"?>
<VTKFile type="PolyData" version="1.0">
  <PolyData>
    <Piece NumberOfPoints="1026" NumberOfPolys="2048">
      <Points>
        <DataArray type="Float32" NumberOfComponents="3" format="binary">
          [base64 encoded data]
        </DataArray>
      </Points>
      <PointData>
        <DataArray type="UInt8" Name="RGB" NumberOfComponents="3" format="binary">
          [base64 encoded data]
        </DataArray>
        <DataArray type="Float32" Name="Normals" NumberOfComponents="3" format="binary">
          [base64 encoded data]
        </DataArray>
      </PointData>
      <Polys>
        <DataArray type="Int32" Name="connectivity" format="binary">
          [base64 encoded data]
        </DataArray>
      </Polys>
    </Piece>
  </PolyData>
</VTKFile>
```

**Usado por:**
- ParaView
- Outros softwares VTK

### JSON (JavaScript Object Notation)

**O que é:** Formato de texto legível para intercâmbio de dados.

**Usado por:**
- Visualizadores web (Three.js, etc.)
- Debug e inspeção
- Transferência para outras linguagens

---

## 🚀 Como Executar - Guia Completo

### Pré-requisitos

1. **Node.js** versão 16 ou superior
   ```bash
   node --version
   # Deve mostrar v16.x.x ou superior
   ```

2. **Arquivos VTK WASM** (já incluídos no projeto):
   - `vtkWebAssembly.mjs`
   - `vtkWebAssembly.wasm`

### Instalação

```bash
# Navegar para o diretório do projeto
cd /home/gabriel/Documentos/vtk-wasm/vtk/vtk-9.5.20251004-wasm64-emscripten

# Não precisa instalar dependências, tudo já está incluído!
```

### Comandos Disponíveis

```bash
# 1. Testar setup
npm test

# 2. Pipeline principal (modo procedural)
npm run pipeline

# 3. Pipeline com cores
npm run colors

# 4. Exportar para JSON
npm run json

# 5. Processamento em lote
npm run batch

# 6. Limpar arquivos gerados
npm run clean
```

### Fluxo de Trabalho Típico

#### Cenário 1: Testar o Sistema

```bash
# Passo 1: Verificar se tudo funciona
npm test

# Passo 2: Gerar geometria de teste
npm run pipeline

# Passo 3: Ver resultados
ls -lh output.*
# output.ply  89.2K
# output.vtp  125.4K

# Passo 4: Visualizar (se tiver ParaView instalado)
paraview output.vtp
```

#### Cenário 2: Processar Arquivo PLY Real

```bash
# Passo 1: Coloque seu arquivo PLY no diretório
cp /caminho/para/seu/scan.ply ./input.ply

# Passo 2: Editar vtk-pipeline-to-potree.mjs
# Mudar linha:
#   mode: 'PLY_FILE',

# Passo 3: Executar
npm run pipeline

# Passo 4: Verificar resultados
ls -lh output.*
```

#### Cenário 3: Processar Múltiplos Arquivos

```bash
# Passo 1: Copiar todos arquivos PLY para o diretório
cp /caminho/para/scans/*.ply ./

# Passo 2: Executar processamento em lote
npm run batch

# Passo 3: Ver resultados
ls -lh processed/
# scan-001-processed.ply
# scan-001-processed.vtp
# scan-001-data.json
# scan-002-processed.ply
# ...
```

#### Cenário 4: Preparar para Visualizador Web

```bash
# Passo 1: Gerar dados JSON
npm run json

# Passo 2: Abrir template HTML no navegador
firefox viewer-template.html
# ou
google-chrome viewer-template.html

# Passo 3: Carregar potree-format.json na interface
```

---

## 🎓 Casos de Uso Reais

### 1. Processamento de Scan LIDAR

**Situação:** Você tem um scan LIDAR de um edifício em formato PLY.

**Processo:**
1. Colocar arquivo PLY no diretório
2. Configurar `vtk-pipeline-to-potree.mjs` para modo `PLY_FILE`
3. Ajustar parâmetros de suavização se necessário
4. Executar pipeline
5. Resultado: Nuvem de pontos limpa e otimizada

**Benefícios:**
- Remove pontos duplicados
- Suaviza ruído
- Calcula normais para melhor renderização
- Reduz tamanho do arquivo

### 2. Preparação para Potree

**Situação:** Você precisa visualizar grande nuvem de pontos no navegador.

**Processo:**
1. Processar PLY com este pipeline
2. Exportar para JSON: `npm run json`
3. Usar `potree-format.json` como base
4. Converter para formato Potree octree com `PotreeConverter`
5. Visualizar no navegador com Potree

### 3. Geração de Dataset de Teste

**Situação:** Precisa de geometria 3D para testar algoritmos.

**Processo:**
1. Usar `vtk-pipeline-with-colors.mjs` como base
2. Modificar código para gerar diferentes formas
3. Exportar em múltiplos formatos (VTP, PLY, JSON)
4. Usar em seus testes

### 4. Conversão de Formatos

**Situação:** Converter PLY para VTP ou JSON.

**Processo:**
1. Carregar PLY
2. Aplicar pipeline (ou desabilitar filtros)
3. Salvar em formato desejado

### 5. Análise de Qualidade de Scan

**Situação:** Verificar qualidade de scans 3D.

**Processo:**
1. Processar em lote todos os scans
2. Analisar metadados JSON gerados
3. Verificar número de pontos, bounds, presença de dados
4. Identificar scans problemáticos

---

## 🔧 Personalização e Extensão

### Adicionar Novos Filtros VTK

```javascript
// Exemplo: Adicionar vtkDecimatePro (redução de polígonos)

// Após os filtros existentes:
if (CONFIG.filters.enableDecimate) {
  console.log('      → Aplicando vtkDecimatePro...');
  const decimateFilter = vtkModule.vtkDecimatePro.New();
  decimateFilter.SetInputData(currentPolyData);
  decimateFilter.SetTargetReduction(0.5);  // Reduzir 50%
  decimateFilter.Update();
  currentPolyData = decimateFilter.GetOutput();
  console.log(`        Resultado: ${currentPolyData.GetNumberOfCells()} células`);
}
```

### Adicionar Novos Atributos

```javascript
// Exemplo: Adicionar curvatura como atributo

const curvatureFilter = vtkModule.vtkCurvatures.New();
curvatureFilter.SetInputData(polyData);
curvatureFilter.SetCurvatureTypeToGaussian();
curvatureFilter.Update();
polyData = curvatureFilter.GetOutput();

// Curvatura agora está disponível como array de dados de ponto
const curvatureArray = polyData.GetPointData().GetArray('Gauss_Curvature');
```

### Criar Novo Modo de Processamento

```javascript
// Adicionar ao CONFIG:
mode: 'CYLINDER',

// Adicionar no código:
} else if (CONFIG.mode === 'CYLINDER') {
  console.log('[2/7] Gerando cilindro...');
  const cylinder = vtkModule.vtkCylinderSource.New();
  cylinder.SetResolution(32);
  cylinder.SetRadius(1.0);
  cylinder.SetHeight(2.0);
  cylinder.Update();
  polyData = cylinder.GetOutput();
  console.log(`      ✓ Cilindro gerado: ${polyData.GetNumberOfPoints()} pontos`);
}
```

### Exportar para Novos Formatos

```javascript
// Exemplo: Exportar para OBJ

const objWriter = vtkModule.vtkOBJWriter.New();
objWriter.SetInputData(polyData);
objWriter.SetFileName('/output.obj');
objWriter.Write();

const objData = vtkModule.FS.readFile('/output.obj');
writeFileSync('output.obj', objData);
console.log('✓ Arquivo OBJ salvo: output.obj');
```

---

## 🐛 Troubleshooting

### Problema: "Module not found: vtkWebAssembly.mjs"

**Causa:** Arquivos VTK WASM não estão no diretório.

**Solução:**
```bash
# Verificar se arquivos existem
ls -l vtkWebAssembly.*

# Se não existirem, você precisa obtê-los do site do VTK
# ou de uma distribuição WebAssembly do VTK
```

### Problema: "Node.js version too old"

**Causa:** Node.js versão < 16.

**Solução:**
```bash
# Verificar versão
node --version

# Atualizar Node.js (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verificar novamente
node --version
```

### Problema: "Cannot read .ply file"

**Causa:** Arquivo PLY não está no formato correto ou caminho errado.

**Solução:**
```bash
# Verificar se arquivo existe
ls -l input.ply

# Verificar formato (deve começar com "ply")
head -n 10 input.ply

# Verificar caminho no código
# Em vtk-pipeline-to-potree.mjs:
# inputPath: 'input.ply',  # Caminho correto?
```

### Problema: "Out of memory"

**Causa:** Arquivo PLY muito grande.

**Solução:**
```bash
# Aumentar heap size do Node.js
node --max-old-space-size=8192 vtk-pipeline-to-potree.mjs

# Ou desabilitar alguns filtros
# No CONFIG:
# enableSmooth: false,
```

### Problema: Pipeline muito lento

**Causa:** Muitas iterações de suavização ou geometria muito detalhada.

**Solução:**
```javascript
// Reduzir iterações de suavização
filters: {
  smoothIterations: 5,  // Ao invés de 20
}

// Ou desabilitar suavização completamente
filters: {
  enableSmooth: false,
}
```

### Problema: Cores não aparecem no PLY

**Causa:** PLY writer está em modo ASCII ou não está preservando scalars.

**Solução:**
```javascript
// Verificar se cores estão sendo adicionadas
const colorArray = polyData.GetPointData().GetScalars();
if (!colorArray) {
  console.log('⚠️ Nenhum scalar (cor) encontrado!');
}

// Forçar modo binário
plyWriter.SetFileTypeToBinary();
```

---

## 📚 Recursos e Referências

### Documentação VTK

- **VTK Official:** https://vtk.org/
- **VTK Documentation:** https://vtk.org/documentation/
- **VTK Examples:** https://kitware.github.io/vtk-examples/site/
- **VTK Classes:** https://vtk.org/doc/nightly/html/annotated.html

### WebAssembly

- **Emscripten:** https://emscripten.org/
- **WebAssembly.org:** https://webassembly.org/

### Potree

- **Potree GitHub:** https://github.com/potree/potree
- **Potree Converter:** https://github.com/potree/PotreeConverter
- **Potree Examples:** http://potree.org/

### Formatos 3D

- **PLY Format:** http://paulbourke.net/dataformats/ply/
- **VTK File Formats:** https://vtk.org/wp-content/uploads/2015/04/file-formats.pdf

### Node.js

- **Node.js:** https://nodejs.org/
- **ES Modules:** https://nodejs.org/api/esm.html

---

## 🎯 Próximos Passos

Depois de processar seus dados com este pipeline, você pode:

### 1. Visualização

**ParaView** (VTP):
```bash
paraview output.vtp
```

**CloudCompare** (PLY):
```bash
cloudcompare output.ply
```

**Navegador Web** (JSON):
```bash
# Abrir viewer-template.html
firefox viewer-template.html
```

### 2. Conversão para Potree

**Usando PotreeConverter:**
```bash
# Instalar PotreeConverter (se ainda não tiver)
# https://github.com/potree/PotreeConverter

# Converter PLY para formato Potree
PotreeConverter output.ply -o potree_output -p index

# Servir com servidor web
cd potree_output
python3 -m http.server 8000

# Abrir no navegador
# http://localhost:8000
```

### 3. Integração com Aplicações Web

**Three.js:**
```javascript
// Carregar dados JSON
fetch('potree-format.json')
  .then(res => res.json())
  .then(data => {
    const geometry = new THREE.BufferGeometry();
    
    geometry.setAttribute('position',
      new THREE.Float32BufferAttribute(data.positions, 3)
    );
    
    geometry.setAttribute('color',
      new THREE.Uint8BufferAttribute(data.colors, 3, true)
    );
    
    const material = new THREE.PointsMaterial({
      size: 0.01,
      vertexColors: true
    });
    
    const pointCloud = new THREE.Points(geometry, material);
    scene.add(pointCloud);
  });
```

### 4. Pipeline Customizado

Crie seu próprio script baseado nos exemplos:
```javascript
#!/usr/bin/env node
import { vtk } from './vtkWebAssembly.mjs';

const vtkModule = await vtk();

// Seu pipeline customizado aqui...
// - Ler seus dados
// - Aplicar seus filtros específicos
// - Fazer análises customizadas
// - Exportar nos formatos que você precisa
```

---

## 🤝 Contribuindo

Este é um projeto de exemplo educacional. Sinta-se livre para:

- Modificar e adaptar para suas necessidades
- Adicionar novos filtros VTK
- Criar novos modos de exportação
- Otimizar performance
- Compartilhar melhorias

---

## 📄 Licença

MIT License - Use livremente para projetos pessoais ou comerciais.

---

## 🙋 FAQ

### P: Preciso instalar o VTK separadamente?

**R:** Não! Os arquivos `vtkWebAssembly.mjs` e `vtkWebAssembly.wasm` já contêm tudo o que você precisa.

### P: Funciona no navegador?

**R:** Os scripts são para Node.js, mas você pode adaptar para navegador. O VTK WASM funciona em ambos.

### P: Qual o tamanho máximo de arquivo PLY?

**R:** Depende da memória disponível. Para arquivos muito grandes (>100MB), considere aumentar heap size do Node.js ou processar em chunks.

### P: Posso usar com TypeScript?

**R:** Sim! Basta renomear para `.ts` e adicionar tipos. Você pode precisar criar declarações de tipos para VTK WASM.

### P: Como adicionar suporte para outros formatos (OBJ, STL, etc.)?

**R:** O VTK WASM suporta vários readers/writers. Procure por `vtkOBJReader`, `vtkSTLReader`, etc. no módulo VTK.

### P: Posso rodar em CI/CD?

**R:** Sim! Os scripts funcionam em ambientes headless. Perfeito para pipelines automatizados.

### P: Como melhorar a performance?

**R:**
- Desabilitar filtros não essenciais
- Reduzir iterações de suavização
- Usar modo binário para I/O
- Aumentar heap size do Node.js
- Processar em lote durante a noite

---

## 📧 Contato e Suporte

Para questões sobre:
- **VTK**: Fóruns VTK (https://discourse.vtk.org/)
- **Potree**: GitHub Issues (https://github.com/potree/potree/issues)
- **WebAssembly**: Stack Overflow com tag `webassembly`

---

## 🎉 Conclusão

Este projeto fornece uma **base sólida** para processamento de geometria 3D e nuvens de pontos usando **VTK WebAssembly em JavaScript**.

**Principais vantagens:**
- ✅ Sem compilação C++
- ✅ Pipeline completo e configurável
- ✅ Múltiplos formatos de saída
- ✅ Pronto para integração com Potree
- ✅ Extensível e customizável
- ✅ Bem documentado

**Comece agora:**
```bash
npm test && npm run pipeline
```

**Boa sorte com seus projetos 3D! 🚀**

---

*Última atualização: 31 de dezembro de 2025*
