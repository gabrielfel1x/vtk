#!/usr/bin/env node

/**
 * Processamento em Lote - VTK WASM
 *
 * Processa múltiplos arquivos PLY aplicando o mesmo pipeline VTK
 * e gerando saídas estruturadas para cada arquivo.
 */

import { vtk } from './vtkWebAssembly.mjs';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'fs';
import { join, basename, extname } from 'path';

// ============================================================================
// CONFIGURAÇÃO
// ============================================================================

const BATCH_CONFIG = {
  inputDir: './',              // Diretório com arquivos PLY de entrada
  inputPattern: /\.ply$/i,     // Padrão para encontrar arquivos PLY
  outputDir: './processed',    // Diretório de saída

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

// ============================================================================
// INICIALIZAÇÃO
// ============================================================================

console.log('='.repeat(80));
console.log('PROCESSAMENTO EM LOTE - VTK WASM');
console.log('='.repeat(80));
console.log();

console.log('Inicializando VTK WASM...');
const vtkModule = await vtk();
console.log('✓ VTK WASM inicializado\n');

// Criar diretório de saída se não existir
if (!existsSync(BATCH_CONFIG.outputDir)) {
  mkdirSync(BATCH_CONFIG.outputDir, { recursive: true });
  console.log(`✓ Diretório de saída criado: ${BATCH_CONFIG.outputDir}\n`);
}

// ============================================================================
// ENCONTRAR ARQUIVOS PLY
// ============================================================================

console.log(`Procurando arquivos PLY em: ${BATCH_CONFIG.inputDir}`);

const files = readdirSync(BATCH_CONFIG.inputDir).filter(file =>
  BATCH_CONFIG.inputPattern.test(file)
);

if (files.length === 0) {
  console.log('✗ Nenhum arquivo PLY encontrado!');
  console.log();
  console.log('Dica: Crie arquivos PLY de teste ou ajuste BATCH_CONFIG.inputDir');
  process.exit(1);
}

console.log(`✓ Encontrados ${files.length} arquivo(s) PLY:\n`);
files.forEach((file, idx) => {
  console.log(`  ${idx + 1}. ${file}`);
});
console.log();

// ============================================================================
// FUNÇÃO DE PROCESSAMENTO
// ============================================================================

function processPolyData(polyData, config) {
  let currentData = polyData;

  // vtkCleanPolyData
  if (config.filters.enableClean) {
    const cleanFilter = vtkModule.vtkCleanPolyData.New();
    cleanFilter.SetInputData(currentData);
    cleanFilter.Update();
    currentData = cleanFilter.GetOutput();
  }

  // vtkSmoothPolyDataFilter
  if (config.filters.enableSmooth) {
    const smoothFilter = vtkModule.vtkSmoothPolyDataFilter.New();
    smoothFilter.SetInputData(currentData);
    smoothFilter.SetNumberOfIterations(config.filters.smoothIterations);
    smoothFilter.SetRelaxationFactor(config.filters.smoothRelaxationFactor);
    smoothFilter.Update();
    currentData = smoothFilter.GetOutput();
  }

  // vtkPolyDataNormals
  if (config.filters.enableNormals) {
    const normalsFilter = vtkModule.vtkPolyDataNormals.New();
    normalsFilter.SetInputData(currentData);
    normalsFilter.ComputePointNormalsOn();
    normalsFilter.Update();
    currentData = normalsFilter.GetOutput();
  }

  return currentData;
}

function extractData(polyData) {
  const numPoints = polyData.GetNumberOfPoints();
  const points = polyData.GetPoints().GetData();
  const pointData = polyData.GetPointData();

  const result = {
    numPoints: numPoints,
    numCells: polyData.GetNumberOfCells(),
    bounds: {
      x: [polyData.GetBounds()[0], polyData.GetBounds()[1]],
      y: [polyData.GetBounds()[2], polyData.GetBounds()[3]],
      z: [polyData.GetBounds()[4], polyData.GetBounds()[5]]
    },
    points: new Float32Array(numPoints * 3),
    colors: null,
    normals: null
  };

  // Extrair pontos
  for (let i = 0; i < numPoints; i++) {
    const pt = [0, 0, 0];
    points.GetTuple(i, pt);
    result.points[i * 3 + 0] = pt[0];
    result.points[i * 3 + 1] = pt[1];
    result.points[i * 3 + 2] = pt[2];
  }

  // Extrair cores
  const colorArray = pointData.GetArray('RGB') || pointData.GetArray('Colors') || pointData.GetScalars();
  if (colorArray) {
    result.colors = new Uint8Array(numPoints * 3);
    for (let i = 0; i < numPoints; i++) {
      const c = [0, 0, 0];
      colorArray.GetTuple(i, c);
      result.colors[i * 3 + 0] = c[0] > 1 ? c[0] : c[0] * 255;
      result.colors[i * 3 + 1] = c[1] > 1 ? c[1] : c[1] * 255;
      result.colors[i * 3 + 2] = c[2] > 1 ? c[2] : c[2] * 255;
    }
  }

  // Extrair normais
  const normalsArray = pointData.GetNormals();
  if (normalsArray) {
    result.normals = new Float32Array(numPoints * 3);
    for (let i = 0; i < numPoints; i++) {
      const n = [0, 0, 0];
      normalsArray.GetTuple(i, n);
      result.normals[i * 3 + 0] = n[0];
      result.normals[i * 3 + 1] = n[1];
      result.normals[i * 3 + 2] = n[2];
    }
  }

  return result;
}

// ============================================================================
// PROCESSAR CADA ARQUIVO
// ============================================================================

const results = [];

for (let idx = 0; idx < files.length; idx++) {
  const file = files[idx];
  const fileBaseName = basename(file, extname(file));

  console.log('─'.repeat(80));
  console.log(`Processando [${idx + 1}/${files.length}]: ${file}`);
  console.log('─'.repeat(80));

  try {
    // Ler arquivo PLY
    console.log('  → Lendo arquivo...');
    const inputPath = join(BATCH_CONFIG.inputDir, file);
    const plyData = readFileSync(inputPath);

    // Escrever no filesystem virtual
    const virtualPath = `/${file}`;
    vtkModule.FS.writeFile(virtualPath, plyData);

    // Carregar com vtkPLYReader
    console.log('  → Carregando com vtkPLYReader...');
    const plyReader = vtkModule.vtkPLYReader.New();
    plyReader.SetFileName(virtualPath);
    plyReader.Update();

    let polyData = plyReader.GetOutput();
    const originalPoints = polyData.GetNumberOfPoints();
    console.log(`     ${originalPoints} pontos, ${polyData.GetNumberOfCells()} células`);

    // Aplicar pipeline de filtros
    console.log('  → Aplicando filtros VTK...');
    polyData = processPolyData(polyData, BATCH_CONFIG);
    console.log(`     Resultado: ${polyData.GetNumberOfPoints()} pontos, ${polyData.GetNumberOfCells()} células`);

    // Extrair dados
    console.log('  → Extraindo dados...');
    const extractedData = extractData(polyData);

    // Salvar VTP
    if (BATCH_CONFIG.output.saveVTP) {
      const vtpFileName = `${fileBaseName}-processed.vtp`;
      const vtpVirtualPath = `/${vtpFileName}`;

      const vtpWriter = vtkModule.vtkXMLPolyDataWriter.New();
      vtpWriter.SetInputData(polyData);
      vtpWriter.SetFileName(vtpVirtualPath);
      vtpWriter.Write();

      const vtpData = vtkModule.FS.readFile(vtpVirtualPath);
      const vtpOutputPath = join(BATCH_CONFIG.outputDir, vtpFileName);
      writeFileSync(vtpOutputPath, vtpData);

      console.log(`  → VTP salvo: ${vtpFileName} (${vtpData.length} bytes)`);
    }

    // Salvar PLY
    if (BATCH_CONFIG.output.savePLY) {
      const plyFileName = `${fileBaseName}-processed.ply`;
      const plyVirtualPath = `/${plyFileName}`;

      const plyWriter = vtkModule.vtkPLYWriter.New();
      plyWriter.SetInputData(polyData);
      plyWriter.SetFileName(plyVirtualPath);
      plyWriter.SetFileTypeToASCII();
      plyWriter.Write();

      const plyOutputData = vtkModule.FS.readFile(plyVirtualPath);
      const plyOutputPath = join(BATCH_CONFIG.outputDir, plyFileName);
      writeFileSync(plyOutputPath, plyOutputData);

      console.log(`  → PLY salvo: ${plyFileName} (${plyOutputData.length} bytes)`);
    }

    // Salvar JSON
    if (BATCH_CONFIG.output.saveJSON) {
      const jsonFileName = `${fileBaseName}-data.json`;
      const jsonData = {
        fileName: file,
        processedAt: new Date().toISOString(),
        numPoints: extractedData.numPoints,
        numCells: extractedData.numCells,
        bounds: extractedData.bounds,
        hasColors: extractedData.colors !== null,
        hasNormals: extractedData.normals !== null,
        // Incluir apenas alguns pontos de amostra para não criar JSONs enormes
        samplePoints: []
      };

      const numSamples = Math.min(10, extractedData.numPoints);
      for (let i = 0; i < numSamples; i++) {
        jsonData.samplePoints.push({
          x: extractedData.points[i * 3 + 0],
          y: extractedData.points[i * 3 + 1],
          z: extractedData.points[i * 3 + 2],
          color: extractedData.colors ? {
            r: extractedData.colors[i * 3 + 0],
            g: extractedData.colors[i * 3 + 1],
            b: extractedData.colors[i * 3 + 2]
          } : null,
          normal: extractedData.normals ? {
            x: extractedData.normals[i * 3 + 0],
            y: extractedData.normals[i * 3 + 1],
            z: extractedData.normals[i * 3 + 2]
          } : null
        });
      }

      const jsonOutputPath = join(BATCH_CONFIG.outputDir, jsonFileName);
      writeFileSync(jsonOutputPath, JSON.stringify(jsonData, null, 2));

      console.log(`  → JSON salvo: ${jsonFileName}`);
    }

    results.push({
      file: file,
      success: true,
      numPoints: extractedData.numPoints,
      numCells: extractedData.numCells
    });

    console.log('  ✓ Arquivo processado com sucesso');

  } catch (error) {
    console.log(`  ✗ ERRO ao processar arquivo: ${error.message}`);
    results.push({
      file: file,
      success: false,
      error: error.message
    });
  }

  console.log();
}

// ============================================================================
// RESUMO FINAL
// ============================================================================

console.log('='.repeat(80));
console.log('RESUMO DO PROCESSAMENTO EM LOTE');
console.log('='.repeat(80));
console.log();

const successCount = results.filter(r => r.success).length;
const failCount = results.filter(r => !r.success).length;

console.log(`Total de arquivos: ${results.length}`);
console.log(`✓ Sucesso: ${successCount}`);
console.log(`✗ Falhas: ${failCount}`);
console.log();

if (successCount > 0) {
  console.log('Arquivos processados com sucesso:');
  results.filter(r => r.success).forEach(r => {
    console.log(`  • ${r.file} (${r.numPoints} pontos, ${r.numCells} células)`);
  });
  console.log();
}

if (failCount > 0) {
  console.log('Arquivos com erro:');
  results.filter(r => !r.success).forEach(r => {
    console.log(`  • ${r.file}: ${r.error}`);
  });
  console.log();
}

console.log(`Arquivos salvos em: ${BATCH_CONFIG.outputDir}/`);
console.log();

console.log('='.repeat(80));
