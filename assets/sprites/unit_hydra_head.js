/**
 * ヒュドラの首の仮のスプライト（手で書いた仮の絵。エディタで描き直して差し替える）。他のファイルに依存しない。付け根は下端の中央（x 0・y 最大）、頭は左（城の方）を向く。
 * 既定のexportは、スプライトデータ（format・formatVersion・bounds・elements・source）と、
 * それを描く draw(ctx) を持つ1つのオブジェクト。座標の単位はpx、基準点は原点(0, 0)、y軸は下向き。
 */
const spriteData = {
  "format": "oz-vector-editor-sprite",
  "formatVersion": 2,
  "bounds": {
    "minX": -36,
    "minY": -102,
    "maxX": 36,
    "maxY": 2
  },
  "elements": [
    {
      "kind": "polyline",
      "id": "shape-1",
      "points": [
        {
          "x": -12,
          "y": 0
        },
        {
          "x": 12,
          "y": 0
        },
        {
          "x": 16,
          "y": -30
        },
        {
          "x": 20,
          "y": -60
        },
        {
          "x": 10,
          "y": -80
        },
        {
          "x": -6,
          "y": -80
        },
        {
          "x": -8,
          "y": -55
        },
        {
          "x": -10,
          "y": -30
        }
      ],
      "closed": true,
      "strokeColor": "#000000",
      "strokeWidth": 4,
      "fillColor": "#8a5cc8"
    },
    {
      "kind": "polyline",
      "id": "shape-2",
      "points": [
        {
          "x": -30,
          "y": -76
        },
        {
          "x": -4,
          "y": -70
        },
        {
          "x": 30,
          "y": -72
        },
        {
          "x": 22,
          "y": -62
        },
        {
          "x": -6,
          "y": -62
        },
        {
          "x": -26,
          "y": -68
        }
      ],
      "closed": true,
      "strokeColor": "#000000",
      "strokeWidth": 4,
      "fillColor": "#8a5cc8"
    },
    {
      "kind": "polyline",
      "id": "shape-3",
      "points": [
        {
          "x": -34,
          "y": -86
        },
        {
          "x": -8,
          "y": -100
        },
        {
          "x": 24,
          "y": -100
        },
        {
          "x": 34,
          "y": -88
        },
        {
          "x": 30,
          "y": -72
        },
        {
          "x": -4,
          "y": -70
        },
        {
          "x": -30,
          "y": -74
        }
      ],
      "closed": true,
      "strokeColor": "#000000",
      "strokeWidth": 4,
      "fillColor": "#8a5cc8"
    },
    {
      "kind": "polyline",
      "id": "shape-4",
      "points": [
        {
          "x": -6,
          "y": -92
        },
        {
          "x": 0,
          "y": -96
        },
        {
          "x": 6,
          "y": -91
        },
        {
          "x": 0,
          "y": -88
        }
      ],
      "closed": true,
      "strokeColor": "#000000",
      "strokeWidth": 4,
      "fillColor": "#ffffff"
    }
  ],
  "source": {
    "format": "oz-vector-editor",
    "version": 2,
    "shapes": [
      {
        "type": "path",
        "id": "shape-1",
        "points": [
          {
            "x": -12,
            "y": 0
          },
          {
            "x": 12,
            "y": 0
          },
          {
            "x": 16,
            "y": -30
          },
          {
            "x": 20,
            "y": -60
          },
          {
            "x": 10,
            "y": -80
          },
          {
            "x": -6,
            "y": -80
          },
          {
            "x": -8,
            "y": -55
          },
          {
            "x": -10,
            "y": -30
          }
        ],
        "closed": true,
        "segments": [
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          }
        ],
        "strokeColor": "#000000",
        "strokeWidth": 4,
        "fillColor": "#8a5cc8"
      },
      {
        "type": "path",
        "id": "shape-2",
        "points": [
          {
            "x": -30,
            "y": -76
          },
          {
            "x": -4,
            "y": -70
          },
          {
            "x": 30,
            "y": -72
          },
          {
            "x": 22,
            "y": -62
          },
          {
            "x": -6,
            "y": -62
          },
          {
            "x": -26,
            "y": -68
          }
        ],
        "closed": true,
        "segments": [
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          }
        ],
        "strokeColor": "#000000",
        "strokeWidth": 4,
        "fillColor": "#8a5cc8"
      },
      {
        "type": "path",
        "id": "shape-3",
        "points": [
          {
            "x": -34,
            "y": -86
          },
          {
            "x": -8,
            "y": -100
          },
          {
            "x": 24,
            "y": -100
          },
          {
            "x": 34,
            "y": -88
          },
          {
            "x": 30,
            "y": -72
          },
          {
            "x": -4,
            "y": -70
          },
          {
            "x": -30,
            "y": -74
          }
        ],
        "closed": true,
        "segments": [
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          }
        ],
        "strokeColor": "#000000",
        "strokeWidth": 4,
        "fillColor": "#8a5cc8"
      },
      {
        "type": "path",
        "id": "shape-4",
        "points": [
          {
            "x": -6,
            "y": -92
          },
          {
            "x": 0,
            "y": -96
          },
          {
            "x": 6,
            "y": -91
          },
          {
            "x": 0,
            "y": -88
          }
        ],
        "closed": true,
        "segments": [
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          },
          {
            "kind": "line"
          }
        ],
        "strokeColor": "#000000",
        "strokeWidth": 4,
        "fillColor": "#ffffff"
      }
    ]
  }
};

const DEFAULT_STROKE_WIDTH = 2;

/**
 * スプライトを ctx へ描く。ctx の現在の変換の上に、原点(0, 0)を基準に描く。呼び出し前後で ctx の状態は変わらない。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 */
function draw(ctx) {
    ctx.save();
    try {
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'miter';
        ctx.miterLimit = 10;
        ctx.setLineDash([]);
        for (const element of spriteData.elements) {
            drawElement(ctx, element);
        }
    } finally {
        ctx.restore();
    }
}

/**
 * 描画要素1つの塗りと線を描く（パス → 塗り → 線の順）。
 * 塗るのは、fillColor が文字列で、かつ kind が polyline または ellipse で closed が true の要素だけ（fill() は引数なし）。
 * 線を描くのは strokeColor が文字列の要素だけ。どちらも描かない要素はパスも組み立てない。
 * 形の項目が足りない要素・未知の kind の要素は塗りも線も描かない。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - 描画要素
 */
function drawElement(ctx, element) {
    const shouldStroke = typeof element.strokeColor === 'string';
    const shouldFill = typeof element.fillColor === 'string' && element.closed === true
        && (element.kind === 'polyline' || element.kind === 'ellipse');
    if (!shouldStroke && !shouldFill) {
        return;
    }
    switch (element.kind) {
        case 'polyline': {
            const points = element.points;
            if (!Array.isArray(points) || points.length < 2) {
                return;
            }
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            if (element.closed === true) {
                ctx.closePath();
            }
            break;
        }
        case 'quadratic': {
            const points = element.points;
            if (!Array.isArray(points) || points.length < 3) {
                return;
            }
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            ctx.quadraticCurveTo(points[1].x, points[1].y, points[2].x, points[2].y);
            break;
        }
        case 'ellipse': {
            if (typeof element.radiusX !== 'number' || !(element.radiusX >= 0)
                || typeof element.radiusY !== 'number' || !(element.radiusY >= 0)) {
                return;
            }
            ctx.beginPath();
            ctx.ellipse(element.x, element.y, element.radiusX, element.radiusY, 0, element.startAngle, element.endAngle);
            if (element.closed === true) {
                ctx.closePath();
            }
            break;
        }
        default:
            return;
    }
    if (shouldFill) {
        ctx.fillStyle = element.fillColor;
        ctx.fill();
    }
    if (shouldStroke) {
        ctx.strokeStyle = element.strokeColor;
        ctx.lineWidth = typeof element.strokeWidth === 'number' && Number.isFinite(element.strokeWidth) && element.strokeWidth > 0
            ? element.strokeWidth
            : DEFAULT_STROKE_WIDTH;
        ctx.stroke();
    }
}

export default { ...spriteData, draw };
