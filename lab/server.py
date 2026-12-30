"""独立本机入口。只挂载工作台构建目录，不注册记录、洞察或外部模型接口。"""
import argparse
from pathlib import Path

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from .research import InvalidTopic, run

WEB = Path(__file__).resolve().parents[1] / 'dist' / 'research-lab'
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


class Experiment(BaseModel):
    model_config = ConfigDict(strict=True, extra='forbid')
    topic: str = Field(min_length=1, max_length=100)
    followUp: bool


@app.middleware('http')
async def local_only(request: Request, call_next):
    host = request.headers.get('host', '')
    if request.url.hostname != '127.0.0.1' or request.url.netloc != host:
        return JSONResponse({}, 403)
    if request.method == 'POST' and request.headers.get('origin') != f'http://{host}':
        return JSONResponse({}, 403)
    response = await call_next(request)
    response.headers['Cache-Control'] = 'no-store'
    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['Content-Security-Policy'] = "default-src 'self'; frame-ancestors 'none'; base-uri 'none'"
    return response


@app.exception_handler(RequestValidationError)
async def invalid_request(request, exc):
    return JSONResponse({'message': '只接受 1 至 100 字的公开研究主题和补查开关。'}, 422)


@app.post('/api/experiment')
def experiment(task: Experiment):
    try:
        return run(task.topic, task.followUp)
    except InvalidTopic:
        return JSONResponse({'message': '请改用公开学习主题。工作台不处理个人风险、诊断和用药问题。'}, 422)
    except (ValueError, OSError):
        return JSONResponse({'message': '无法核验知识或引用，已停止。请检查知识快照并重启工作台。'}, 503)


# 测试可在前端构建前直接导入 API。
app.mount('/', StaticFiles(directory=WEB, html=True, check_dir=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8950)
    args = parser.parse_args()
    if not (WEB / 'index.html').is_file():
        parser.error('请先运行 pnpm build:lab')
    uvicorn.run(app, host='127.0.0.1', port=args.port, access_log=False, proxy_headers=False)
