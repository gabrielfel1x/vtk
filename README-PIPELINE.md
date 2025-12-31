# VTK WASM Pipeline para Preparação de Dados Potree

Script completo em JavaScript (ES Module) para processar geometria 3D usando VTK WebAssembly e preparar dados para uso futuro em pipelines do Potree.

## Características

✅ **100% JavaScript/Node.js** - Sem C++, sem compilação, sem emsdk
✅ **Apenas VTK WASM** - Não usa vtk.js
✅ **Dois modos de operação**:
  - Geração procedural de geometria (vtkSphereSource)
  - Leitura de nuvem de pontos PLY (vtkPLYReader)
✅ **Pipeline completo de filtros VTK**:
  - vtkCleanPolyData
  - vtkSmoothPolyDataFilter
  - vtkPolyDataNormals
✅ **Extração completa de dados** para estrutura JavaScript (pontos, cores, normais, atributos)
✅ **Salvamento em VTP e PLY**

## Requisitos

- Node.js (versão 16+)
- Arquivos VTK WASM no mesmo diretório:
  - `vtkWebAssembly.mjs`
  - `vtkWebAssembly.wasm`

## Estrutura de Arquivos

```
vtk-9.5.20251004-wasm64-emscripten/
├── vtkWebAssembly.mjs          # Módulo VTK WASM
├── vtkWebAssembly.wasm         # Binário VTK WASM
├── vtk-pipeline-to-potree.mjs  # Script principal (ESTE ARQUIVO)
├── input.ply                   # Arquivo PLY de exemplo (para modo PLY_FILE)
├── output.vtp                  # Saída VTP (gerado após execução)
└── output.ply                  # Saída PLY (gerado após execução)
```

## Uso Básico

### Modo 1: Geração Procedural (Esfera)

```bash
# Edite o script e configure:
# CONFIG.mode = 'PROCEDURAL'

node vtk-pipeline-to-potree.mjs
```

Gera uma esfera parametrizada, aplica filtros e extrai dados.

### Modo 2: Leitura de Arquivo PLY

```bash
# Edite o script e configure:
# CONFIG.mode = 'PLY_FILE'
# CONFIG.plyFile.inputPath = 'input.ply'

node vtk-pipeline-to-potree.mjs
```

Lê um arquivo PLY existente, aplica filtros e extrai dados.

## Configuração

Todas as configurações estão no objeto `CONFIG` no início do script:

```javascript
const CONFIG = {
  // Modo: 'PROCEDURAL' ou 'PLY_FILE'
  mode: 'PROCEDURAL',

  // Parâmetros da esfera (modo PROCEDURAL)
  procedural: {
    resolution: 32,  // Resolução da malha
    radius: 1.0      // Raio da esfera
  },

  // Arquivo PLY de entrada (modo PLY_FILE)
  plyFile: {
    inputPath: 'input.ply',
    virtualPath: '/input.ply'
  },

  // Configuração de filtros
  filters: {
    enableClean: true,              // vtkCleanPolyData
    enableSmooth: true,             // vtkSmoothPolyDataFilter
    enableNormals: true,            // vtkPolyDataNormals
    smoothIterations: 20,           // Iterações de suavização
    smoothRelaxationFactor: 0.1     // Fator de relaxamento
  },

  // Arquivos de saída
  output: {
    vtpFile: 'output.vtp',   // Arquivo VTP
    plyFile: 'output.ply',   // Arquivo PLY
    enablePLY: true          // Habilitar saída PLY
  }
};
```

## Função vtkPolyDataToPotree()

A função principal `vtkPolyDataToPotree(polyData)` extrai todos os dados do vtkPolyData e retorna uma estrutura JavaScript:

```javascript
{
  metadata: {
    numPoints: 1234,
    numCells: 2468,
    bounds: {
      xMin: -1.0, xMax: 1.0,
      yMin: -1.0, yMax: 1.0,
      zMin: -1.0, zMax: 1.0
    },
    hasColors: true,
    hasNormals: true,
    hasScalars: false
  },
  points: Float32Array([...]),    // [x, y, z, x, y, z, ...]
  colors: Uint8Array([...]),      // [r, g, b, r, g, b, ...] (0-255)
  normals: Float32Array([...]),   // [nx, ny, nz, nx, ny, nz, ...]
  scalars: Float32Array([...]) | null,
  attributes: {
    'CustomAttr': {
      data: Float32Array([...]),
      numComponents: 3,
      description: '...'
    }
  }
}
```

### Extração de Dados

- **Pontos (XYZ)**: Sempre extraídos como `Float32Array`
- **Cores (RGB)**: Procura por arrays chamados `RGB`, `Colors`, `RGBA`, etc. Normaliza para 0-255
- **Normais**: Extrai normais de ponto se existirem
- **Escalares**: Extrai valores escalares (intensidade, etc.)
- **Atributos customizados**: Todos os outros arrays em PointData são preservados

## Integração com Potree

A estrutura de dados extraída pode ser usada para:

### 1. Conversão para LAZ/LAS (Cloud Optimized Point Cloud)

```javascript
// Pseudo-código - usando biblioteca LAZ/LAS
import { LASWriter } from 'las-writer'; // biblioteca hipotética

const lasWriter = new LASWriter();
for (let i = 0; i < potreeData.metadata.numPoints; i++) {
  lasWriter.addPoint({
    x: potreeData.points[i * 3 + 0],
    y: potreeData.points[i * 3 + 1],
    z: potreeData.points[i * 3 + 2],
    r: potreeData.colors ? potreeData.colors[i * 3 + 0] : 255,
    g: potreeData.colors ? potreeData.colors[i * 3 + 1] : 255,
    b: potreeData.colors ? potreeData.colors[i * 3 + 2] : 255
  });
}
lasWriter.save('output.laz');
```

### 2. Exportação para JSON estruturado

```javascript
import { writeFileSync } from 'fs';

const potreeJSON = {
  version: '1.0',
  bounds: potreeData.metadata.bounds,
  numPoints: potreeData.metadata.numPoints,
  points: Array.from(potreeData.points),
  colors: potreeData.colors ? Array.from(potreeData.colors) : null,
  normals: potreeData.normals ? Array.from(potreeData.normals) : null
};

writeFileSync('potree-data.json', JSON.stringify(potreeJSON, null, 2));
```

### 3. Geração de PLY simplificado para PotreeConverter

O script já gera um arquivo PLY que pode ser usado com o PotreeConverter:

```bash
# Usando PotreeConverter (ferramenta separada)
PotreeConverter output.ply -o potree_output -p potree_index
```

### 4. Criação de Octree Customizado

```javascript
// Pseudo-código para criação de octree
import { Octree } from 'octree-library'; // biblioteca hipotética

const octree = new Octree(potreeData.metadata.bounds);
for (let i = 0; i < potreeData.metadata.numPoints; i++) {
  octree.insert({
    position: [
      potreeData.points[i * 3 + 0],
      potreeData.points[i * 3 + 1],
      potreeData.points[i * 3 + 2]
    ],
    color: potreeData.colors ? [
      potreeData.colors[i * 3 + 0],
      potreeData.colors[i * 3 + 1],
      potreeData.colors[i * 3 + 2]
    ] : null
  });
}

octree.serialize('potree-octree');
```

## Exemplo de Saída

```
================================================================================
VTK WebAssembly Pipeline - Preparação de Dados para Potree
================================================================================

[1/7] Inicializando módulo VTK WebAssembly...
      ✓ VTK WASM inicializado com sucesso

[2/7] Gerando geometria procedural (esfera)...
      Parâmetros: resolução=32, raio=1
      ✓ Esfera gerada: 962 pontos, 1920 células

[3/7] Aplicando pipeline de filtros VTK...
      → Aplicando vtkCleanPolyData...
        Resultado: 962 pontos, 1920 células
      → Aplicando vtkSmoothPolyDataFilter (20 iterações)...
        Resultado: 962 pontos, 1920 células
      → Aplicando vtkPolyDataNormals...
        Resultado: 962 pontos, 1920 células
      ✓ Pipeline de filtros concluído

[4/7] Extraindo dados para estrutura compatível com Potree...
      Metadados:
        - Pontos: 962
        - Células: 1920
        - Bounds: X[-0.998, 0.998] Y[-0.998, 0.998] Z[-1.000, 1.000]
        - Cores: Não
        - Normais: Sim
        - Escalares: Não
      ✓ Dados extraídos com sucesso

[5/7] Exemplo de acesso aos dados extraídos...
      Primeiros 3 pontos (XYZ):
        Ponto 0: [0.0000, 0.0000, -1.0000]
        Ponto 1: [0.0987, 0.0000, -0.9951]
        Ponto 2: [0.1951, 0.0000, -0.9808]
      Primeiras 3 normais:
        Normal 0: [0.0000, 0.0000, -1.0000]
        Normal 1: [0.0987, 0.0000, -0.9951]
        Normal 2: [0.1951, 0.0000, -0.9808]

[6/7] Salvando arquivo VTP...
      ✓ Arquivo VTP salvo: output.vtp (123456 bytes)

[7/7] Salvando arquivo PLY...
      ✓ Arquivo PLY salvo: output.ply (78910 bytes)

================================================================================
PIPELINE CONCLUÍDO COM SUCESSO!
================================================================================

Próximos passos sugeridos para integração com Potree:
  1. Use os dados de potreeData.points, potreeData.colors e potreeData.normals
  2. Serializar em formato LAZ/LAS usando bibliotecas JavaScript
  3. Ou converter para Potree format usando PotreeConverter
  4. Ou gerar octree customizado usando os dados extraídos

Arquivos gerados:
  - output.vtp (formato VTK XML)
  - output.ply (formato PLY)
```

## Extensões Sugeridas

### Adicionar novos filtros VTK

```javascript
// Exemplo: vtkDecimatePro para redução de malha
if (CONFIG.filters.enableDecimate) {
  const decimateFilter = vtkModule.vtkDecimatePro.New();
  decimateFilter.SetInputData(currentPolyData);
  decimateFilter.SetTargetReduction(0.9); // 90% de redução
  decimateFilter.Update();
  currentPolyData = decimateFilter.GetOutput();
}
```

### Adicionar cores procedurais

```javascript
// Após gerar a esfera, adicionar cores baseadas na altura
const colorArray = vtkModule.vtkFloatArray.New();
colorArray.SetName('Colors');
colorArray.SetNumberOfComponents(3);
colorArray.SetNumberOfTuples(numPoints);

for (let i = 0; i < numPoints; i++) {
  const point = [0, 0, 0];
  polyData.GetPoint(i, point);
  const z = point[2];

  // Gradiente de cor baseado em Z
  const r = (z + 1.0) / 2.0; // 0-1
  const g = 0.5;
  const b = 1.0 - r;

  colorArray.SetTuple(i, [r * 255, g * 255, b * 255]);
}

polyData.GetPointData().SetScalars(colorArray);
```

### Processar múltiplos arquivos em lote

```javascript
const inputFiles = ['scan1.ply', 'scan2.ply', 'scan3.ply'];

for (const file of inputFiles) {
  CONFIG.plyFile.inputPath = file;
  CONFIG.output.vtpFile = file.replace('.ply', '.vtp');
  // ... executar pipeline
}
```

## Troubleshooting

### Erro: "Cannot find module 'vtkWebAssembly.mjs'"
- Verifique se os arquivos `.mjs` e `.wasm` estão no mesmo diretório do script
- Use caminhos absolutos se necessário

### Erro ao ler arquivo PLY
- Verifique se o arquivo PLY existe e está no formato correto
- Confira o caminho em `CONFIG.plyFile.inputPath`

### Normais não aparecem
- Certifique-se de que `CONFIG.filters.enableNormals = true`
- Algumas geometrias procedurais podem não ter normais por padrão

### Cores não aparecem
- Verifique se o PLY de entrada tem propriedades de cor (red, green, blue)
- Para geometria procedural, você precisa adicionar cores manualmente

## Licença

Este script é fornecido como exemplo de uso do VTK WebAssembly.

## Referências

- [VTK Documentation](https://vtk.org/doc/nightly/html/)
- [Potree](https://github.com/potree/potree)
- [PLY Format](http://paulbourke.net/dataformats/ply/)
