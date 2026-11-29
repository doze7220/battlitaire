/**
 * OZ Vector Editor が出力したスプライト（ESモジュール）。他のファイルに依存しない。
 * 既定のexportは、スプライトデータ（format・formatVersion・bounds・elements・source）と、
 * それを描く draw(ctx) を持つ1つのオブジェクト。座標の単位はpx、基準点は原点(0, 0)、y軸は下向き。
 */
const spriteData = {
  "format": "oz-vector-editor-sprite",
  "formatVersion": 5,
  "bounds": {
    "minX": -120.54451545068818,
    "minY": -78,
    "maxX": 125.00232564475876,
    "maxY": 39.19854936685775
  },
  "elements": [
    {
      "kind": "bezierPath",
      "points": [
        {
          "x": 119,
          "y": 1
        },
        {
          "x": 105,
          "y": 16
        },
        {
          "x": 60,
          "y": 31
        },
        {
          "x": -27,
          "y": 31
        },
        {
          "x": -108,
          "y": 11
        },
        {
          "x": -110,
          "y": -3
        },
        {
          "x": -2,
          "y": -72
        },
        {
          "x": 106,
          "y": -3
        }
      ],
      "closed": true,
      "segments": [
        {
          "kind": "cubic",
          "control1": {
            "x": 118.83333333333333,
            "y": 4.166666666666666
          },
          "control2": {
            "x": 114.83333333333333,
            "y": 11
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": 95.16666666666667,
            "y": 21
          },
          "control2": {
            "x": 82,
            "y": 28.5
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": 38,
            "y": 33.5
          },
          "control2": {
            "x": 1,
            "y": 34.333333333333336
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": -55,
            "y": 27.666666666666668
          },
          "control2": {
            "x": -94.16666666666667,
            "y": 16.666666666666668
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": -121.83333333333333,
            "y": 5.333333333333333
          },
          "control2": {
            "x": -109.33333333333333,
            "y": 1.666666666666667
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": -110,
            "y": -41.10764773832476
          },
          "control2": {
            "x": -61.646752981725705,
            "y": -72
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": 57.646752981725705,
            "y": -72
          },
          "control2": {
            "x": 106,
            "y": -41.10764773832476
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": 110.33333333333333,
            "y": -1.6666666666666667
          },
          "control2": {
            "x": 119.16666666666667,
            "y": -2.1666666666666665
          }
        }
      ],
      "strokeColor": "#050505",
      "strokeWidth": 12,
      "fillColor": "#6ec6ee"
    },
    {
      "kind": "ellipse",
      "x": 49,
      "y": -29,
      "radiusX": 28,
      "radiusY": 16,
      "rotation": 0,
      "startAngle": 0,
      "endAngle": 6.283185307179586,
      "closed": true,
      "strokeColor": "#000000",
      "strokeWidth": 12,
      "fillColor": "#dff4ff"
    }
  ],
  "source": {
    "format": "oz-vector-editor",
    "version": 5,
    "shapes": [
      {
        "type": "path",
        "id": "shape-321",
        "points": [
          {
            "x": 119,
            "y": 1
          },
          {
            "x": 105,
            "y": 16
          },
          {
            "x": 60,
            "y": 31
          },
          {
            "x": -27,
            "y": 31
          },
          {
            "x": -108,
            "y": 11
          },
          {
            "x": -110,
            "y": -3
          },
          {
            "x": -2,
            "y": -72
          },
          {
            "x": 106,
            "y": -3
          }
        ],
        "closed": true,
        "segments": [
          {
            "kind": "smooth"
          },
          {
            "kind": "smooth"
          },
          {
            "kind": "smooth"
          },
          {
            "kind": "smooth"
          },
          {
            "kind": "smooth"
          },
          {
            "kind": "bezier",
            "control1": {
              "x": -110,
              "y": -41.10764773832476
            },
            "control2": {
              "x": -61.646752981725705,
              "y": -72
            }
          },
          {
            "kind": "bezier",
            "control1": {
              "x": 57.646752981725705,
              "y": -72
            },
            "control2": {
              "x": 106,
              "y": -41.10764773832476
            }
          },
          {
            "kind": "smooth"
          }
        ],
        "strokeColor": "#050505",
        "strokeWidth": 12,
        "fillColor": "#6ec6ee",
        "name": "弧 1",
        "visible": true,
        "locked": false
      },
      {
        "type": "circle",
        "id": "shape-2",
        "points": [
          {
            "x": 49,
            "y": -29
          },
          {
            "x": 77,
            "y": -29
          },
          {
            "x": 49,
            "y": -45
          },
          {
            "x": 77,
            "y": -29
          },
          {
            "x": 77,
            "y": -29
          }
        ],
        "strokeColor": "#000000",
        "strokeWidth": 12,
        "fillColor": "#dff4ff",
        "name": "円 1",
        "visible": true,
        "locked": false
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
 * 描画要素1つの形の項目が足りているか（パスを組み立てられるか）を返す。kind ごとの条件は次のとおり。
 * polyline は points が2点以上の配列、quadratic は points が3点以上の配列、
 * bezierPath は points が2点以上の配列で segments の数が一致し（閉じていれば points の数、開いていれば points の数 - 1）、各区間が line、または control1・control2 を持つ cubic、
 * ellipse は radiusX・radiusY が0以上の数値。未知の kind は false。fillColor・strokeColor・closed の値は見ない。
 * @param {Object} element - 描画要素
 * @returns {boolean} 形の項目が足りていれば true
 */
function canTrace(element) {
    switch (element.kind) {
        case 'polyline':
            return Array.isArray(element.points) && element.points.length >= 2;
        case 'quadratic':
            return Array.isArray(element.points) && element.points.length >= 3;
        case 'bezierPath': {
            const points = element.points;
            const segments = element.segments;
            if (!Array.isArray(points) || points.length < 2 || !Array.isArray(segments)
                || segments.length !== (element.closed === true ? points.length : points.length - 1)) {
                return false;
            }
            for (const segment of segments) {
                if (typeof segment !== 'object' || segment === null) {
                    return false;
                }
                if (segment.kind === 'cubic') {
                    if (typeof segment.control1 !== 'object' || segment.control1 === null
                        || typeof segment.control2 !== 'object' || segment.control2 === null) {
                        return false;
                    }
                } else if (segment.kind !== 'line') {
                    return false;
                }
            }
            return true;
        }
        case 'ellipse':
            return typeof element.radiusX === 'number' && element.radiusX >= 0
                && typeof element.radiusY === 'number' && element.radiusY >= 0;
        default:
            return false;
    }
}

/**
 * 描画要素1つの形のパスを ctx へ足す（beginPath は呼ばない。canTrace が true の要素だけに使う）。
 * 始点への moveTo から、線・曲線・楕円の命令、閉じた要素の closePath まで。
 * ellipse の rotation（ラジアン）が有限の数値でなければ0として描く（rotation の無い版3以前の要素も描ける）。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - 描画要素（canTrace が true）
 */
function traceElement(ctx, element) {
    switch (element.kind) {
        case 'polyline': {
            const points = element.points;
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
            ctx.moveTo(points[0].x, points[0].y);
            ctx.quadraticCurveTo(points[1].x, points[1].y, points[2].x, points[2].y);
            break;
        }
        case 'bezierPath': {
            const points = element.points;
            const segments = element.segments;
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 0; i < segments.length; i++) {
                const end = points[(i + 1) % points.length];
                if (segments[i].kind === 'cubic') {
                    ctx.bezierCurveTo(segments[i].control1.x, segments[i].control1.y, segments[i].control2.x, segments[i].control2.y, end.x, end.y);
                } else if (!(element.closed === true && i === points.length - 1)) {
                    ctx.lineTo(end.x, end.y);
                }
            }
            if (element.closed === true) {
                ctx.closePath();
            }
            break;
        }
        case 'ellipse': {
            ctx.ellipse(element.x, element.y, element.radiusX, element.radiusY, Number.isFinite(element.rotation) ? element.rotation : 0, element.startAngle, element.endAngle);
            if (element.closed === true) {
                ctx.closePath();
            }
            break;
        }
        default:
            break;
    }
}

/**
 * 描画要素 compoundPath（複数の輪郭を持つ1つの要素）を描く（beginPath → 輪郭ごとのパス → 塗り → 線の順）。
 * 塗るのは fillColor が文字列のとき（輪郭の種類・closed を問わない。開いた輪郭も塗りでは始点と終点を結んだ形として数える）、fill('evenodd') で塗る。
 * 線を描くのは strokeColor が文字列のときだけ。どちらも描かない要素はパスも組み立てない。
 * outlines が配列でない・空、または canTrace が false の輪郭（形の項目が足りない・未知の kind・入れ子の compoundPath）が1つでもあれば何も描かない
 * （一部だけ描くと穴が塗られた形になり、何も描かないより見た目を誤らせるため）。
 * ellipse の輪郭は、前の輪郭の終点とつながる直線ができないよう、先に始点へ moveTo してから楕円を足す。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - compoundPath の描画要素
 */
function drawCompoundPath(ctx, element) {
    const shouldStroke = typeof element.strokeColor === 'string';
    const shouldFill = typeof element.fillColor === 'string';
    if (!shouldStroke && !shouldFill) {
        return;
    }
    const outlines = element.outlines;
    if (!Array.isArray(outlines) || outlines.length === 0) {
        return;
    }
    for (const outline of outlines) {
        if (typeof outline !== 'object' || outline === null || !canTrace(outline)) {
            return;
        }
    }
    ctx.beginPath();
    for (const outline of outlines) {
        if (outline.kind === 'ellipse') {
            const rotation = Number.isFinite(outline.rotation) ? outline.rotation : 0;
            const ex = outline.radiusX * Math.cos(outline.startAngle);
            const ey = outline.radiusY * Math.sin(outline.startAngle);
            const cosR = Math.cos(rotation);
            const sinR = Math.sin(rotation);
            ctx.moveTo(outline.x + ex * cosR - ey * sinR, outline.y + ex * sinR + ey * cosR);
        }
        traceElement(ctx, outline);
    }
    if (shouldFill) {
        ctx.fillStyle = element.fillColor;
        ctx.fill('evenodd');
    }
    if (shouldStroke) {
        ctx.strokeStyle = element.strokeColor;
        ctx.lineWidth = typeof element.strokeWidth === 'number' && Number.isFinite(element.strokeWidth) && element.strokeWidth > 0
            ? element.strokeWidth
            : DEFAULT_STROKE_WIDTH;
        ctx.stroke();
    }
}

/**
 * 描画要素1つの塗りと線を描く（パス → 塗り → 線の順）。
 * kind が compoundPath の要素は drawCompoundPath で描く（塗りの規則はそちらに書く）。
 * ほかの要素で塗るのは、fillColor が文字列で、かつ kind が polyline・ellipse・bezierPath のいずれかで closed が true の要素だけ（fill() は引数なし）。
 * 線を描くのは strokeColor が文字列の要素だけ。どちらも描かない要素はパスも組み立てない。
 * 形の項目が足りない要素・未知の kind の要素は塗りも線も描かない。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 * @param {Object} element - 描画要素
 */
function drawElement(ctx, element) {
    if (element.kind === 'compoundPath') {
        drawCompoundPath(ctx, element);
        return;
    }
    const shouldStroke = typeof element.strokeColor === 'string';
    const shouldFill = typeof element.fillColor === 'string' && element.closed === true
        && (element.kind === 'polyline' || element.kind === 'ellipse' || element.kind === 'bezierPath');
    if (!shouldStroke && !shouldFill) {
        return;
    }
    if (!canTrace(element)) {
        return;
    }
    ctx.beginPath();
    traceElement(ctx, element);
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
