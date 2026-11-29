/**
 * OZ Vector Editor が出力したスプライト（ESモジュール）。他のファイルに依存しない。
 * 既定のexportは、スプライトデータ（format・formatVersion・bounds・elements・source）と、
 * それを描く draw(ctx) を持つ1つのオブジェクト。座標の単位はpx、基準点は原点(0, 0)、y軸は下向き。
 */
const spriteData = {
  "format": "oz-vector-editor-sprite",
  "formatVersion": 5,
  "bounds": {
    "minX": -189.50000000000003,
    "minY": -138.5,
    "maxX": 199.49999999999994,
    "maxY": 140.5
  },
  "elements": [
    {
      "kind": "bezierPath",
      "points": [
        {
          "x": 185.99639522676165,
          "y": 49.86933147573957
        },
        {
          "x": 164.2962515800797,
          "y": 85.80138588856276
        },
        {
          "x": 94.54578985860205,
          "y": 121.73344030138595
        },
        {
          "x": -40.305102802921425,
          "y": 121.73344030138595
        },
        {
          "x": -165.8559339015812,
          "y": 73.8240344176217
        },
        {
          "x": -168.9559544225358,
          "y": 40.28745029898671
        },
        {
          "x": -1.5548462909893956,
          "y": -125
        },
        {
          "x": 165.846261840557,
          "y": 40.28745029898671
        }
      ],
      "closed": true,
      "segments": [
        {
          "kind": "cubic",
          "control1": {
            "x": 185.73806018334878,
            "y": 57.45498740733558
          },
          "control2": {
            "x": 179.53801914143963,
            "y": 73.8240344176217
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": 149.0544840187198,
            "y": 97.77873735950382
          },
          "control2": {
            "x": 128.64601558910223,
            "y": 115.74476456591542
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": 60.44556412810186,
            "y": 127.72211603685649
          },
          "control2": {
            "x": 3.095184490442449,
            "y": 129.71834128201334
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": -83.7053900962853,
            "y": 113.74853932075858
          },
          "control2": {
            "x": -144.41412529831214,
            "y": 87.39836608468825
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": -187.29774250485028,
            "y": 60.249702750555166
          },
          "control2": {
            "x": -167.92261424888426,
            "y": 51.46631167186504
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": -168.9559544225358,
            "y": -50.998287839558884
          },
          "control2": {
            "x": -94.00792541681811,
            "y": -125
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": 90.89823283483932,
            "y": -125
          },
          "control2": {
            "x": 165.846261840557,
            "y": -50.998287839558884
          }
        },
        {
          "kind": "cubic",
          "control1": {
            "x": 172.56297296929188,
            "y": 43.48141069123766
          },
          "control2": {
            "x": 186.25473027017452,
            "y": 42.28367554414356
          }
        }
      ],
      "strokeColor": "#050505",
      "strokeWidth": 27,
      "fillColor": "#6ec6ee"
    },
    {
      "kind": "ellipse",
      "x": 72.4359021882967,
      "y": -30.096118353714736,
      "radiusX": 45.0241432652127,
      "radiusY": 38.66190944978056,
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
            "x": 185.99639522676165,
            "y": 49.86933147573957
          },
          {
            "x": 164.2962515800797,
            "y": 85.80138588856276
          },
          {
            "x": 94.54578985860205,
            "y": 121.73344030138595
          },
          {
            "x": -40.305102802921425,
            "y": 121.73344030138595
          },
          {
            "x": -165.8559339015812,
            "y": 73.8240344176217
          },
          {
            "x": -168.9559544225358,
            "y": 40.28745029898671
          },
          {
            "x": -1.5548462909893956,
            "y": -125
          },
          {
            "x": 165.846261840557,
            "y": 40.28745029898671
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
              "x": -168.9559544225358,
              "y": -50.998287839558884
            },
            "control2": {
              "x": -94.00792541681811,
              "y": -125
            }
          },
          {
            "kind": "bezier",
            "control1": {
              "x": 90.89823283483932,
              "y": -125
            },
            "control2": {
              "x": 165.846261840557,
              "y": -50.998287839558884
            }
          },
          {
            "kind": "smooth"
          }
        ],
        "strokeColor": "#050505",
        "strokeWidth": 27,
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
            "x": 72.4359021882967,
            "y": -30.096118353714736
          },
          {
            "x": 117.4600454535094,
            "y": -30.096118353714736
          },
          {
            "x": 72.4359021882967,
            "y": -68.7580278034953
          },
          {
            "x": 117.4600454535094,
            "y": -30.096118353714736
          },
          {
            "x": 117.4600454535094,
            "y": -30.096118353714736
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
