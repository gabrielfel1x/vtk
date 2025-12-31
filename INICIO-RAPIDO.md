# Guia de Início Rápido

## Passo 1: Verificar Setup

Primeiro, verifique se seu ambiente está configurado corretamente:

```bash
npm test
# ou
node test-vtk-setup.mjs
```

Se todos os testes passarem, você está pronto! ✓

## Passo 2: Rodar o Pipeline Principal

### Modo 1: Geração Procedural (Esfera)

```bash
npm run pipeline
# ou
node vtk-pipeline-to-potree.mjs
```

Este modo:
- Gera uma esfera parametrizada
- Aplica filtros VTK (Clean, Smooth, Normals)
- Extrai todos os dados (pontos, normais)
- Salva em `output.vtp` e `output.ply`

### Modo 2: Processar Arquivo PLY

1. Edite `vtk-pipeline-to-potree.mjs`
2. Altere a linha:
   ```javascript
   mode: 'PROCEDURAL',  // Mude para 'PLY_FILE'
   ```
3. Configure o caminho do arquivo PLY:
   ```javascript
   plyFile: {
     inputPath: 'input.ply',  // Seu arquivo PLY aqui
     virtualPath: '/input.ply'
   }
   ```
4. Execute:
   ```bash
   node vtk-pipeline-to-potree.mjs
   ```

## Passo 3: Pipeline com Cores Procedurais

Para gerar uma esfera colorida com gradiente:

```bash
npm run colors
# ou
node vtk-pipeline-with-colors.mjs
```

Este script:
- Gera esfera com 64x64 de resolução
- Adiciona gradiente de cores baseado em altura (Z)
  - Azul = partes baixas
  - Verde = meio
  - Vermelho = partes altas
- Aplica filtros e gera `colored-sphere.vtp` e `colored-sphere.ply`

## Estrutura de Dados Extraídos

Todos os scripts extraem dados do VTK para estruturas JavaScript:

```javascript
{
  metadata: {
    numPoints: 1234,
    bounds: { xMin, xMax, yMin, yMax, zMin, zMax },
    hasColors: true,
    hasNormals: true
  },
  points: Float32Array,    // [x,y,z, x,y,z, ...]
  colors: Uint8Array,      // [r,g,b, r,g,b, ...] 0-255
  normals: Float32Array    // [nx,ny,nz, nx,ny,nz, ...]
}
```

## Customização Rápida

### Alterar Resolução da Esfera

Em `vtk-pipeline-to-potree.mjs`:

```javascript
procedural: {
  resolution: 64,  // Mais alto = mais detalhes
  radius: 2.0      // Tamanho da esfera
}
```

### Alterar Parâmetros de Suavização

```javascript
filters: {
  enableSmooth: true,
  smoothIterations: 50,        // Mais iterações = mais suave
  smoothRelaxationFactor: 0.2  // 0.0 - 1.0
}
```

### Desabilitar Filtros

```javascript
filters: {
  enableClean: false,    // Pular vtkCleanPolyData
  enableSmooth: false,   // Pular suavização
  enableNormals: false   // Pular cálculo de normais
}
```

## Próximos Passos para Potree

### Opção 1: PotreeConverter (Recomendado)

```bash
# Baixe PotreeConverter de: https://github.com/potree/PotreeConverter
# Execute:
PotreeConverter output.ply -o potree_output -p potree_index

# Ou com o PLY colorido:
PotreeConverter colored-sphere.ply -o potree_colored -p potree_index
```

### Opção 2: Conversão Manual para LAZ/LAS

Use os dados extraídos (`potreeData`) para criar arquivos LAZ:

```javascript
// Em seu código
const potreeData = vtkPolyDataToPotree(polyData);

// Agora potreeData.points, .colors, .normals estão disponíveis
// Use biblioteca LAZ/LAS para serializar
```

### Opção 3: Visualização no ParaView

```bash
# Abra os arquivos VTP gerados diretamente no ParaView
paraview output.vtp
# ou
paraview colored-sphere.vtp
```

## Arquivos Gerados

Após executar os scripts, você terá:

| Arquivo | Descrição |
|---------|-----------|
| `output.vtp` | PolyData em formato VTK XML |
| `output.ply` | PolyData em formato PLY ASCII |
| `colored-sphere.vtp` | Esfera colorida (VTP) |
| `colored-sphere.ply` | Esfera colorida (PLY) |

## Limpeza

Para remover arquivos gerados:

```bash
npm run clean
# ou
rm -f output.vtp output.ply colored-sphere.vtp colored-sphere.ply
```

## Troubleshooting

### "Cannot find module vtkWebAssembly.mjs"

Os arquivos `.mjs` e `.wasm` devem estar no mesmo diretório dos scripts.

### "Node version too old"

Você precisa do Node.js v16 ou superior:

```bash
node --version
# Deve mostrar v16.x.x ou superior
```

### Testes falhando

Execute o teste de setup para diagnóstico detalhado:

```bash
npm test
```

### Arquivo PLY não encontrado

Verifique se:
- O arquivo existe: `ls -la input.ply`
- O caminho em `CONFIG.plyFile.inputPath` está correto
- Você tem permissão de leitura

## Comandos Úteis

```bash
# Verificar setup
npm test

# Pipeline padrão (esfera)
npm run pipeline

# Pipeline com cores
npm run colors

# Limpar arquivos gerados
npm run clean

# Ver detalhes do PLY gerado
head -n 20 output.ply

# Ver tamanho dos arquivos
ls -lh *.vtp *.ply
```

## Referência Rápida de Configuração

```javascript
// vtk-pipeline-to-potree.mjs - Objeto CONFIG

const CONFIG = {
  mode: 'PROCEDURAL',           // ou 'PLY_FILE'

  procedural: {
    resolution: 32,             // 8-256
    radius: 1.0                 // > 0
  },

  plyFile: {
    inputPath: 'input.ply',
    virtualPath: '/input.ply'
  },

  filters: {
    enableClean: true,
    enableSmooth: true,
    enableNormals: true,
    smoothIterations: 20,       // 0-100
    smoothRelaxationFactor: 0.1 // 0.0-1.0
  },

  output: {
    vtpFile: 'output.vtp',
    plyFile: 'output.ply',
    enablePLY: true
  }
};
```

## Suporte

Para mais detalhes, consulte:
- `README-PIPELINE.md` - Documentação completa
- Código-fonte dos scripts (bem comentado)

---

**Pronto para começar!** Execute `npm test` e depois `npm run pipeline` 🚀
