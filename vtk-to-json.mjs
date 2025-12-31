#!/usr/bin/env node

/**
 * VTK WASM para JSON
 *
 * Exemplo de como exportar dados VTK para formato JSON estruturado,
 * útil para visualizadores web, debugging, ou processamento posterior.
 */

import { vtk } from './vtkWebAssembly.mjs';
import { writeFileSync } from 'fs';

console.log('Inicializando VTK WASM...');
const vtkModule = await vtk();
console.log('✓ Inicializado\n');

// ============================================================================
// GERAR GEOMETRIA
// ============================================================================

console.log('Gerando geometria de teste...');
const sphere = vtkModule.vtkSphereSource.New();
sphere.SetThetaResolution(16);
sphere.SetPhiResolution(16);
sphere.SetRadius(10.0);
sphere.Update();

let polyData = sphere.GetOutput();
console.log(`✓ Esfera: ${polyData.GetNumberOfPoints()} pontos\n`);

// Adicionar cores
console.log('Adicionando cores...');
const numPoints = polyData.GetNumberOfPoints();
const colorArray = vtkModule.vtkUnsignedCharArray.New();
colorArray.SetName('RGB');
colorArray.SetNumberOfComponents(3);
colorArray.SetNumberOfTuples(numPoints);

for (let i = 0; i < numPoints; i++) {
  const point = [0, 0, 0];
  polyData.GetPoint(i, point);

  // Cor baseada em posição
  const r = Math.floor(((point[0] + 10) / 20) * 255);
  const g = Math.floor(((point[1] + 10) / 20) * 255);
  const b = Math.floor(((point[2] + 10) / 20) * 255);

  colorArray.SetTuple3(i, r, g, b);
}

polyData.GetPointData().SetScalars(colorArray);
console.log('✓ Cores adicionadas\n');

// Adicionar normais
console.log('Calculando normais...');
const normalsFilter = vtkModule.vtkPolyDataNormals.New();
normalsFilter.SetInputData(polyData);
normalsFilter.ComputePointNormalsOn();
normalsFilter.Update();
polyData = normalsFilter.GetOutput();
console.log('✓ Normais calculadas\n');

// ============================================================================
// EXTRAIR DADOS PARA ESTRUTURA JAVASCRIPT
// ============================================================================

console.log('Extraindo dados...');

function vtkPolyDataToStructuredData(polyData, options = {}) {
  const {
    includePointsArray = true,
    includeColorsArray = true,
    includeNormalsArray = true,
    includeCells = true,
    maxPointsInArrays = 1000 // Limite para não gerar JSONs gigantes
  } = options;

  const result = {
    metadata: {
      type: 'PolyData',
      generatedAt: new Date().toISOString(),
      numPoints: polyData.GetNumberOfPoints(),
      numCells: polyData.GetNumberOfCells()
    },
    bounds: null,
    points: null,
    cells: null,
    pointData: {
      arrays: []
    }
  };

  // Bounds
  const bounds = polyData.GetBounds();
  result.bounds = {
    x: { min: bounds[0], max: bounds[1], range: bounds[1] - bounds[0] },
    y: { min: bounds[2], max: bounds[3], range: bounds[3] - bounds[2] },
    z: { min: bounds[4], max: bounds[5], range: bounds[5] - bounds[4] }
  };

  // Pontos
  const points = polyData.GetPoints().GetData();
  const numPts = points.GetNumberOfTuples();
  const limitedNumPts = Math.min(numPts, maxPointsInArrays);

  if (includePointsArray) {
    result.points = {
      count: numPts,
      included: limitedNumPts,
      data: []
    };

    for (let i = 0; i < limitedNumPts; i++) {
      const pt = [0, 0, 0];
      points.GetTuple(i, pt);
      result.points.data.push({
        id: i,
        x: parseFloat(pt[0].toFixed(4)),
        y: parseFloat(pt[1].toFixed(4)),
        z: parseFloat(pt[2].toFixed(4))
      });
    }

    if (numPts > maxPointsInArrays) {
      result.points.note = `Mostrando apenas ${maxPointsInArrays} de ${numPts} pontos`;
    }
  } else {
    result.points = { count: numPts };
  }

  // Células (topologia)
  if (includeCells) {
    const numCells = polyData.GetNumberOfCells();
    const limitedNumCells = Math.min(numCells, maxPointsInArrays);

    result.cells = {
      count: numCells,
      included: limitedNumCells,
      data: []
    };

    for (let i = 0; i < limitedNumCells; i++) {
      const cell = polyData.GetCell(i);
      const cellType = cell.GetCellType();
      const pointIds = cell.GetPointIds();
      const numIds = pointIds.GetNumberOfIds();

      const ids = [];
      for (let j = 0; j < numIds; j++) {
        ids.push(pointIds.GetId(j));
      }

      result.cells.data.push({
        id: i,
        type: cellType, // 5=triangle, 9=quad, etc.
        pointIds: ids
      });
    }

    if (numCells > maxPointsInArrays) {
      result.cells.note = `Mostrando apenas ${limitedNumCells} de ${numCells} células`;
    }
  } else {
    result.cells = { count: polyData.GetNumberOfCells() };
  }

  // PointData (cores, normais, etc.)
  const pointData = polyData.GetPointData();
  const numArrays = pointData.GetNumberOfArrays();

  for (let arrayIdx = 0; arrayIdx < numArrays; arrayIdx++) {
    const array = pointData.GetArray(arrayIdx);
    const arrayName = array.GetName() || `Array${arrayIdx}`;
    const numComponents = array.GetNumberOfComponents();
    const numTuples = array.GetNumberOfTuples();

    const arrayInfo = {
      name: arrayName,
      components: numComponents,
      count: numTuples,
      included: 0,
      data: []
    };

    // Determinar se incluir dados baseado no nome e opções
    const shouldInclude =
      (arrayName.includes('RGB') || arrayName.includes('Color')) && includeColorsArray ||
      arrayName === 'Normals' && includeNormalsArray;

    if (shouldInclude) {
      const limitedNumTuples = Math.min(numTuples, maxPointsInArrays);
      arrayInfo.included = limitedNumTuples;

      for (let i = 0; i < limitedNumTuples; i++) {
        const tuple = new Array(numComponents).fill(0);
        array.GetTuple(i, tuple);

        const values = tuple.map(v => parseFloat(v.toFixed(4)));

        if (numComponents === 3) {
          arrayInfo.data.push({
            id: i,
            x: values[0],
            y: values[1],
            z: values[2]
          });
        } else {
          arrayInfo.data.push({
            id: i,
            values: values
          });
        }
      }

      if (numTuples > maxPointsInArrays) {
        arrayInfo.note = `Mostrando apenas ${limitedNumTuples} de ${numTuples} valores`;
      }
    }

    result.pointData.arrays.push(arrayInfo);
  }

  return result;
}

// Exportar versão completa (limitada)
const fullData = vtkPolyDataToStructuredData(polyData, {
  includePointsArray: true,
  includeColorsArray: true,
  includeNormalsArray: true,
  includeCells: true,
  maxPointsInArrays: 50 // Limitar para JSON legível
});

writeFileSync('vtk-data-full.json', JSON.stringify(fullData, null, 2));
console.log(`✓ JSON completo salvo: vtk-data-full.json`);
console.log(`  (primeiros 50 pontos/células com dados completos)\n`);

// Exportar versão resumida (apenas metadata)
const summaryData = vtkPolyDataToStructuredData(polyData, {
  includePointsArray: false,
  includeColorsArray: false,
  includeNormalsArray: false,
  includeCells: false
});

writeFileSync('vtk-data-summary.json', JSON.stringify(summaryData, null, 2));
console.log(`✓ JSON resumido salvo: vtk-data-summary.json`);
console.log(`  (apenas metadados, sem arrays de dados)\n`);

// ============================================================================
// FORMATO POTREE-FRIENDLY (Arrays Tipados como Listas)
// ============================================================================

console.log('Gerando formato Potree-friendly...');

function vtkPolyDataToPotreeJSON(polyData) {
  const numPoints = polyData.GetNumberOfPoints();
  const points = polyData.GetPoints().GetData();
  const pointData = polyData.GetPointData();

  // Extrair arrays como listas planas
  const coords = [];
  for (let i = 0; i < numPoints; i++) {
    const pt = [0, 0, 0];
    points.GetTuple(i, pt);
    coords.push(
      parseFloat(pt[0].toFixed(4)),
      parseFloat(pt[1].toFixed(4)),
      parseFloat(pt[2].toFixed(4))
    );
  }

  const result = {
    version: '1.0',
    format: 'potree-compatible',
    numPoints: numPoints,
    bounds: {
      min: [
        polyData.GetBounds()[0],
        polyData.GetBounds()[2],
        polyData.GetBounds()[4]
      ],
      max: [
        polyData.GetBounds()[1],
        polyData.GetBounds()[3],
        polyData.GetBounds()[5]
      ]
    },
    coordinates: coords // [x,y,z, x,y,z, ...]
  };

  // Cores
  const colorArray = pointData.GetArray('RGB') || pointData.GetScalars();
  if (colorArray) {
    const colors = [];
    for (let i = 0; i < numPoints; i++) {
      const c = [0, 0, 0];
      colorArray.GetTuple(i, c);
      colors.push(
        Math.floor(c[0]),
        Math.floor(c[1]),
        Math.floor(c[2])
      );
    }
    result.colors = colors; // [r,g,b, r,g,b, ...]
  }

  // Normais
  const normalsArray = pointData.GetNormals();
  if (normalsArray) {
    const normals = [];
    for (let i = 0; i < numPoints; i++) {
      const n = [0, 0, 0];
      normalsArray.GetTuple(i, n);
      normals.push(
        parseFloat(n[0].toFixed(4)),
        parseFloat(n[1].toFixed(4)),
        parseFloat(n[2].toFixed(4))
      );
    }
    result.normals = normals; // [nx,ny,nz, nx,ny,nz, ...]
  }

  return result;
}

const potreeJSON = vtkPolyDataToPotreeJSON(polyData);
writeFileSync('potree-format.json', JSON.stringify(potreeJSON, null, 2));
console.log(`✓ Formato Potree salvo: potree-format.json`);
console.log(`  Estrutura: coordinates[], colors[], normals[]\n`);

// ============================================================================
// ESTATÍSTICAS
// ============================================================================

console.log('Estatísticas dos arquivos JSON gerados:');
console.log('─'.repeat(70));

const fs = require('fs');

const files = [
  'vtk-data-full.json',
  'vtk-data-summary.json',
  'potree-format.json'
];

for (const file of files) {
  const stats = fs.statSync(file);
  const sizeKB = (stats.size / 1024).toFixed(2);
  console.log(`  ${file.padEnd(30)} ${sizeKB.padStart(10)} KB`);
}

console.log('─'.repeat(70));
console.log();

console.log('✓ Exportação para JSON concluída!\n');
console.log('Usos sugeridos:');
console.log('  - vtk-data-full.json: Visualização/debug de dados VTK');
console.log('  - vtk-data-summary.json: Overview rápido da geometria');
console.log('  - potree-format.json: Base para conversão Potree customizada');
console.log();
console.log('Exemplo de uso do potree-format.json:');
console.log('  const data = JSON.parse(fs.readFileSync("potree-format.json"));');
console.log('  const firstPoint = {');
console.log('    x: data.coordinates[0],');
console.log('    y: data.coordinates[1],');
console.log('    z: data.coordinates[2],');
console.log('    r: data.colors[0],');
console.log('    g: data.colors[1],');
console.log('    b: data.colors[2]');
console.log('  };');
