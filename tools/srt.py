import re,sys,json
def parse(p):
    out=[]
    for b in open(p,encoding='utf-8').read().strip().split('\n\n'):
        ls=b.strip().split('\n'); m=re.findall(r'(\d+):(\d+):(\d+),(\d+)',ls[1])
        ts=[int(h)*3600+int(mi)*60+int(s)+int(ms)/1000 for h,mi,s,ms in m]
        out.append((ts[0],ts[1],' '.join(ls[2:])))
    return out
