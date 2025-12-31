#!/usr/bin/env node

/**
 * VTK WebAssembly Pipeline para Preparação de Dados Potree
 *
 * Script completo para processar geometria 3D usando VTK WASM e preparar dados
 * para pipelines futuros do Potree.
 *
 * Requisitos:
 * - Node.js (com suporte a ES modules)
 * - Arquivos vtkWebAssembly.mjs e vtkWebAssembly.wasm no mesmo diretório
 *
 * Uso: node vtk-pipeline-to-potree.mjs
 */

import { vtk } from './vtkWebAssembly.mjs';
import { readFileSync, writeFileSync } from 'fs';

// ============================================================================
// CONFIGURAÇÃO
// ============================================================================

const CONFIG = {
  // Modo de operação: 'PROCEDURAL' ou 'PLY_FILE'
  mode: 'PROCEDURAL',

  // Configurações para modo PROCEDURAL
  procedural: {
    resolution: 32,  // Resolução da esfera
    radius: 1.0
  },

  // Configurações para modo PLY_FILE
  plyFile: {
    inputPath: 'input.ply',  // Caminho do arquivo PLY de entrada
    virtualPath: '/input.ply' // Caminho no filesystem virtual do WASM
  },

  // Configurações de filtros
  filters: {
    enableClean: true,
    enableSmooth: true,
    enableNormals: true,
    smoothIterations: 20,
    smoothRelaxationFactor: 0.1
  },

  // Configurações de saída
  output: {
    vtpFile: 'output.vtp',
    plyFile: 'output.ply',
    enablePLY: true
  }
};

// ============================================================================
// INICIALIZAÇÃO DO VTK WASM
// ============================================================================

console.log('='.repeat(80));
console.log('VTK WebAssembly Pipeline - Preparação de Dados para Potree');
console.log('='.repeat(80));
console.log();

console.log('[1/7] Inicializando módulo VTK WebAssembly...');
const vtkModule = await vtk();
console.log('      ✓ VTK WASM inicializado com sucesso');
console.log();

// ============================================================================
// CRIAÇÃO/LEITURA DA GEOMETRIA
// ============================================================================

let polyData;

if (CONFIG.mode === 'PROCEDURAL') {
  console.log('[2/7] Gerando geometria procedural (esfera)...');
  console.log(`      Parâmetros: resolução=${CONFIG.procedural.resolution}, raio=${CONFIG.procedural.radius}`);

  const sphereSource = vtkModule.vtkSphereSource.New();
  sphereSource.SetThetaResolution(CONFIG.procedural.resolution);
  sphereSource.SetPhiResolution(CONFIG.procedural.resolution);
  sphereSource.SetRadius(CONFIG.procedural.radius);
  sphereSource.Update();

  polyData = sphereSource.GetOutput();

  const numPoints = polyData.GetNumberOfPoints();
  const numCells = polyData.GetNumberOfCells();
  console.log(`      ✓ Esfera gerada: ${numPoints} pontos, ${numCells} células`);

} else if (CONFIG.mode === 'PLY_FILE') {
  console.log('[2/7] Lendo arquivo PLY...');
  console.log(`      Arquivo: ${CONFIG.plyFile.inputPath}`);

  // Ler arquivo PLY do disco real
  const plyData = readFileSync(CONFIG.plyFile.inputPath);

  // Escrever no filesystem virtual do Emscripten
  vtkModule.FS.writeFile(CONFIG.plyFile.virtualPath, plyData);
  console.log(`      ✓ Arquivo copiado para filesystem virtual: ${CONFIG.plyFile.virtualPath}`);

  // Usar vtkPLYReader
  const plyReader = vtkModule.vtkPLYReader.New();
  plyReader.SetFileName(CONFIG.plyFile.virtualPath);
  plyReader.Update();

  polyData = plyReader.GetOutput();

  const numPoints = polyData.GetNumberOfPoints();
  const numCells = polyData.GetNumberOfCells();
  console.log(`      ✓ PLY carregado: ${numPoints} pontos, ${numCells} células`);

} else {
  throw new Error(`Modo inválido: ${CONFIG.mode}. Use 'PROCEDURAL' ou 'PLY_FILE'`);
}

console.log();

// ============================================================================
// PIPELINE DE FILTROS VTK
// ============================================================================

console.log('[3/7] Aplicando pipeline de filtros VTK...');

let currentPolyData = polyData;

// Filtro 1: vtkCleanPolyData (remove pontos duplicados e células degeneradas)
if (CONFIG.filters.enableClean) {
  console.log('      → Aplicando vtkCleanPolyData...');
  const cleanFilter = vtkModule.vtkCleanPolyData.New();
  cleanFilter.SetInputData(currentPolyData);
  cleanFilter.Update();
  currentPolyData = cleanFilter.GetOutput();
  console.log(`        Resultado: ${currentPolyData.GetNumberOfPoints()} pontos, ${currentPolyData.GetNumberOfCells()} células`);
}

// Filtro 2: vtkSmoothPolyDataFilter (suavização da malha)
if (CONFIG.filters.enableSmooth) {
  console.log(`      → Aplicando vtkSmoothPolyDataFilter (${CONFIG.filters.smoothIterations} iterações)...`);
  const smoothFilter = vtkModule.vtkSmoothPolyDataFilter.New();
  smoothFilter.SetInputData(currentPolyData);
  smoothFilter.SetNumberOfIterations(CONFIG.filters.smoothIterations);
  smoothFilter.SetRelaxationFactor(CONFIG.filters.smoothRelaxationFactor);
  smoothFilter.Update();
  currentPolyData = smoothFilter.GetOutput();
  console.log(`        Resultado: ${currentPolyData.GetNumberOfPoints()} pontos, ${currentPolyData.GetNumberOfCells()} células`);
}

// Filtro 3: vtkPolyDataNormals (cálculo de normais)
if (CONFIG.filters.enableNormals) {
  console.log('      → Aplicando vtkPolyDataNormals...');
  const normalsFilter = vtkModule.vtkPolyDataNormals.New();
  normalsFilter.SetInputData(currentPolyData);
  normalsFilter.ComputePointNormalsOn();
  normalsFilter.ComputeCellNormalsOff();
  normalsFilter.Update();
  currentPolyData = normalsFilter.GetOutput();
  console.log(`        Resultado: ${currentPolyData.GetNumberOfPoints()} pontos, ${currentPolyData.GetNumberOfCells()} células`);
}

console.log('      ✓ Pipeline de filtros concluído');
console.log();

// ============================================================================
// EXTRAÇÃO DE DADOS PARA POTREE (FUNÇÃO PRINCIPAL)
// ============================================================================

/**
 * Extrai dados do vtkPolyData e prepara estrutura para uso futuro no Potree.
 *
 * Esta função NÃO depende do Potree, mas organiza os dados em uma estrutura
 * JavaScript clara e eficiente, adequada para futura serialização em formatos
 * compatíveis com pipelines do Potree (PLY, JSON, buffers binários, etc.).
 *
 * @param {vtkPolyData} polyData - Objeto vtkPolyData do VTK WASM
 * @returns {Object} Estrutura de dados com pontos, cores, normais e metadados
 */
function vtkPolyDataToPotree(polyData) {
  const result = {
    metadata: {
      numPoints: 0,
      numCells: 0,
      bounds: null,
      hasColors: false,
      hasNormals: false,
      hasScalars: false
    },
    points: null,      // Float32Array com [x, y, z, x, y, z, ...]
    colors: null,      // Uint8Array com [r, g, b, r, g, b, ...] ou null
    normals: null,     // Float32Array com [nx, ny, nz, nx, ny, nz, ...] ou null
    scalars: null,     // Float32Array com valores escalares ou null
    attributes: {}     // Outros atributos customizados
  };

  // Metadata básica
  const numPoints = polyData.GetNumberOfPoints();
  const numCells = polyData.GetNumberOfCells();
  result.metadata.numPoints = numPoints;
  result.metadata.numCells = numCells;

  // Bounds (caixa delimitadora)
  const bounds = polyData.GetBounds();
  result.metadata.bounds = {
    xMin: bounds[0], xMax: bounds[1],
    yMin: bounds[2], yMax: bounds[3],
    zMin: bounds[4], zMax: bounds[5]
  };

  // Extrair pontos (coordenadas XYZ)
  const points = polyData.GetPoints();
  const pointsData = points.GetData();
  const numComponents = pointsData.GetNumberOfComponents(); // Deve ser 3 (X, Y, Z)
  const numTuples = pointsData.GetNumberOfTuples();

  result.points = new Float32Array(numTuples * 3);
  for (let i = 0; i < numTuples; i++) {
    const point = [0, 0, 0];
    pointsData.GetTuple(i, point);
    result.points[i * 3 + 0] = point[0];
    result.points[i * 3 + 1] = point[1];
    result.points[i * 3 + 2] = point[2];
  }

  // Extrair PointData (cores, normais, escalares, etc.)
  const pointData = polyData.GetPointData();

  // Tentar extrair cores RGB
  // Cores podem estar em arrays chamados "RGB", "Colors", "RGBA", etc.
  const colorArrayNames = ['RGB', 'Colors', 'RGBA', 'rgb', 'colors'];
  let colorArray = null;

  for (const name of colorArrayNames) {
    colorArray = pointData.GetArray(name);
    if (colorArray) break;
  }

  if (colorArray) {
    const numColorComponents = colorArray.GetNumberOfComponents();
    const numColorTuples = colorArray.GetNumberOfTuples();

    result.colors = new Uint8Array(numColorTuples * 3);
    result.metadata.hasColors = true;

    for (let i = 0; i < numColorTuples; i++) {
      const color = new Array(numColorComponents).fill(0);
      colorArray.GetTuple(i, color);

      // Converter para RGB de 0-255 (assumindo que podem estar em 0-1 ou 0-255)
      const r = color[0] > 1.0 ? Math.min(255, Math.round(color[0])) : Math.round(color[0] * 255);
      const g = color[1] > 1.0 ? Math.min(255, Math.round(color[1])) : Math.round(color[1] * 255);
      const b = color[2] > 1.0 ? Math.min(255, Math.round(color[2])) : Math.round(color[2] * 255);

      result.colors[i * 3 + 0] = r;
      result.colors[i * 3 + 1] = g;
      result.colors[i * 3 + 2] = b;
    }
  }

  // Extrair normais
  const normalsArray = pointData.GetNormals();
  if (normalsArray) {
    const numNormalTuples = normalsArray.GetNumberOfTuples();
    result.normals = new Float32Array(numNormalTuples * 3);
    result.metadata.hasNormals = true;

    for (let i = 0; i < numNormalTuples; i++) {
      const normal = [0, 0, 0];
      normalsArray.GetTuple(i, normal);
      result.normals[i * 3 + 0] = normal[0];
      result.normals[i * 3 + 1] = normal[1];
      result.normals[i * 3 + 2] = normal[2];
    }
  }

  // Extrair escalares (intensidade, etc.)
  const scalarsArray = pointData.GetScalars();
  if (scalarsArray && scalarsArray !== colorArray && scalarsArray !== normalsArray) {
    const numScalarTuples = scalarsArray.GetNumberOfTuples();
    result.scalars = new Float32Array(numScalarTuples);
    result.metadata.hasScalars = true;

    for (let i = 0; i < numScalarTuples; i++) {
      const scalar = [0];
      scalarsArray.GetTuple(i, scalar);
      result.scalars[i] = scalar[0];
    }
  }

  // Iterar sobre todos os arrays de PointData para capturar outros atributos
  const numArrays = pointData.GetNumberOfArrays();
  for (let i = 0; i < numArrays; i++) {
    const array = pointData.GetArray(i);
    const arrayName = array.GetName();

    // Pular arrays já processados
    if (arrayName === 'Normals' || colorArrayNames.includes(arrayName)) {
      continue;
    }

    const numTuples = array.GetNumberOfTuples();
    const numComponents = array.GetNumberOfComponents();

    const attributeData = new Float32Array(numTuples * numComponents);
    for (let j = 0; j < numTuples; j++) {
      const tuple = new Array(numComponents).fill(0);
      array.GetTuple(j, tuple);
      for (let k = 0; k < numComponents; k++) {
        attributeData[j * numComponents + k] = tuple[k];
      }
    }

    result.attributes[arrayName] = {
      data: attributeData,
      numComponents: numComponents,
      description: `Custom attribute: ${arrayName}`
    };
  }

  return result;
}

console.log('[4/7] Extraindo dados para estrutura compatível com Potree...');
const potreeData = vtkPolyDataToPotree(currentPolyData);

console.log('      Metadados:');
console.log(`        - Pontos: ${potreeData.metadata.numPoints}`);
console.log(`        - Células: ${potreeData.metadata.numCells}`);
console.log(`        - Bounds: X[${potreeData.metadata.bounds.xMin.toFixed(3)}, ${potreeData.metadata.bounds.xMax.toFixed(3)}] ` +
            `Y[${potreeData.metadata.bounds.yMin.toFixed(3)}, ${potreeData.metadata.bounds.yMax.toFixed(3)}] ` +
            `Z[${potreeData.metadata.bounds.zMin.toFixed(3)}, ${potreeData.metadata.bounds.zMax.toFixed(3)}]`);
console.log(`        - Cores: ${potreeData.metadata.hasColors ? 'Sim' : 'Não'}`);
console.log(`        - Normais: ${potreeData.metadata.hasNormals ? 'Sim' : 'Não'}`);
console.log(`        - Escalares: ${potreeData.metadata.hasScalars ? 'Sim' : 'Não'}`);

if (Object.keys(potreeData.attributes).length > 0) {
  console.log('      Atributos customizados:');
  for (const [name, attr] of Object.entries(potreeData.attributes)) {
    console.log(`        - ${name}: ${attr.numComponents} componentes`);
  }
}

console.log('      ✓ Dados extraídos com sucesso');
console.log();

// ============================================================================
// EXEMPLO DE USO DOS DADOS EXTRAÍDOS
// ============================================================================

console.log('[5/7] Exemplo de acesso aos dados extraídos...');
console.log(`      Primeiros 3 pontos (XYZ):`);
for (let i = 0; i < Math.min(3, potreeData.metadata.numPoints); i++) {
  const x = potreeData.points[i * 3 + 0];
  const y = potreeData.points[i * 3 + 1];
  const z = potreeData.points[i * 3 + 2];
  console.log(`        Ponto ${i}: [${x.toFixed(4)}, ${y.toFixed(4)}, ${z.toFixed(4)}]`);
}

if (potreeData.normals) {
  console.log(`      Primeiras 3 normais:`);
  for (let i = 0; i < Math.min(3, potreeData.metadata.numPoints); i++) {
    const nx = potreeData.normals[i * 3 + 0];
    const ny = potreeData.normals[i * 3 + 1];
    const nz = potreeData.normals[i * 3 + 2];
    console.log(`        Normal ${i}: [${nx.toFixed(4)}, ${ny.toFixed(4)}, ${nz.toFixed(4)}]`);
  }
}

if (potreeData.colors) {
  console.log(`      Primeiras 3 cores (RGB):`);
  for (let i = 0; i < Math.min(3, potreeData.metadata.numPoints); i++) {
    const r = potreeData.colors[i * 3 + 0];
    const g = potreeData.colors[i * 3 + 1];
    const b = potreeData.colors[i * 3 + 2];
    console.log(`        Cor ${i}: RGB(${r}, ${g}, ${b})`);
  }
}

console.log();

// ============================================================================
// SALVAR ARQUIVO VTP (XML PolyData)
// ============================================================================

console.log('[6/7] Salvando arquivo VTP...');

const vtpWriter = vtkModule.vtkXMLPolyDataWriter.New();
vtpWriter.SetInputData(currentPolyData);
vtpWriter.SetFileName(`/${CONFIG.output.vtpFile}`);
vtpWriter.Write();

// Ler do filesystem virtual e salvar no disco real
const vtpData = vtkModule.FS.readFile(`/${CONFIG.output.vtpFile}`);
writeFileSync(CONFIG.output.vtpFile, vtpData);

console.log(`      ✓ Arquivo VTP salvo: ${CONFIG.output.vtpFile} (${vtpData.length} bytes)`);
console.log();

// ============================================================================
// SALVAR ARQUIVO PLY (OPCIONAL)
// ============================================================================

if (CONFIG.output.enablePLY) {
  console.log('[7/7] Salvando arquivo PLY...');

  const plyWriter = vtkModule.vtkPLYWriter.New();
  plyWriter.SetInputData(currentPolyData);
  plyWriter.SetFileName(`/${CONFIG.output.plyFile}`);
  plyWriter.SetFileTypeToASCII(); // ou SetFileTypeToBinary() para binário
  plyWriter.Write();

  // Ler do filesystem virtual e salvar no disco real
  const plyOutputData = vtkModule.FS.readFile(`/${CONFIG.output.plyFile}`);
  writeFileSync(CONFIG.output.plyFile, plyOutputData);

  console.log(`      ✓ Arquivo PLY salvo: ${CONFIG.output.plyFile} (${plyOutputData.length} bytes)`);
} else {
  console.log('[7/7] Escrita de PLY desabilitada');
}

console.log();

// ============================================================================
// FINALIZAÇÃO
// ============================================================================

console.log('='.repeat(80));
console.log('PIPELINE CONCLUÍDO COM SUCESSO!');
console.log('='.repeat(80));
console.log();
console.log('Próximos passos sugeridos para integração com Potree:');
console.log('  1. Use os dados de potreeData.points, potreeData.colors e potreeData.normals');
console.log('  2. Serializar em formato LAZ/LAS usando bibliotecas JavaScript como copc.js');
console.log('  3. Ou converter para Potree format usando PotreeConverter (linha de comando)');
console.log('  4. Ou gerar octree customizado usando os dados extraídos');
console.log();
console.log('Arquivos gerados:');
console.log(`  - ${CONFIG.output.vtpFile} (formato VTK XML)`);
if (CONFIG.output.enablePLY) {
  console.log(`  - ${CONFIG.output.plyFile} (formato PLY)`);
}
console.log();
