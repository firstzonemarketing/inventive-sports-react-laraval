import {useWording} from './SiteLayout';
import {useLayoutEffect, useRef, useState, type CSSProperties} from 'react';
import {motion, useReducedMotion} from 'framer-motion';
import {ArrowUpRight} from 'lucide-react';
import {Link} from 'react-router-dom';
import type {Sport} from './data';
import {ProgrammeImage} from './ProgrammeImage';
import './sports-mosaic.css';

function MosaicRow({sports, row}: {sports: Sport[]; row: number}) {
  const wording = useWording("SportsMosaic_MosaicRow");

  const [active, setActive] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const previewTap = useRef(false);
  const count = sports.length;
  const reverse = row % 2 === 1;
  // Both sides of each seam use the same moving boundary.
  const cuts = count === 1 ? [0,100] : count === 2
    ? [0,active === null ? (reverse ? 46 : 54) : active === 0 ? 65 : 35,100]
    : active === null ? [0,36,66,100] : [[0,50,75,100],[0,25,75,100],[0,25,50,100]][active];

  return <motion.div className="mosaic-row" onPointerLeave={() => setActive(null)}
    initial={reduced ? false : {backgroundColor:'#090909'}}
    whileInView={{backgroundColor:'#f12b36'}} viewport={{once:true,amount:.1}}
    transition={{delay:.45,duration:.4}}
    onBlur={e => {if (!e.currentTarget.contains(e.relatedTarget)) setActive(null);}}>
    {sports.map((sport, i) => {
      const first = i === 0, last = i === count - 1;
      const selected = active === i || count === 1;
      const style = {
        '--start': cuts[i] + '%', '--end': cuts[i+1] + '%',
        '--left': first ? '0px' : 'var(--cut)',
        '--right': last ? '0px' : 'var(--cut)',
      } as CSSProperties;
      return <motion.div className="mosaic-slot" key={sport.id} style={style}
        initial={reduced ? false : {opacity:0, x:i % 2 ? 55 : -55, y:reverse ? 32 : -32}}
        whileInView={{opacity:1,x:0,y:0}} viewport={{once:true,amount:.1}}
        transition={{duration:.65,delay:i*.08,ease:[.22,.8,.25,1]}}>
        <Link to={`/sports/${sport.slug}`} className="mosaic-panel" data-open={selected}
          onPointerEnter={e => {if (e.pointerType === 'mouse') setActive(i);}}
          onPointerDown={e => {previewTap.current = e.pointerType !== 'mouse' && !selected;}}
          onClick={e => {
            if (e.detail && previewTap.current) {
              e.preventDefault();
              setActive(i);
            }
            previewTap.current = false;
          }}
          onFocus={() => setActive(i)}
          onKeyDown={e => {if (e.key === 'Escape') setActive(null);}}>
          <ProgrammeImage sport={sport} className={'mosaic-' + sport.slug} decorative/>
          <div className="mosaic-copy">
            <h2>{sport.name}</h2>
            <div className="mosaic-reveal"><div>
              <p>{sport.description?.split(/(?<=[.!?])\s+/)[0]}</p>
              <span>{wording("explore_programme")}<ArrowUpRight size={19} aria-hidden="true"/></span>
            </div></div>
          </div>
        </Link>
      </motion.div>;
    })}
  </motion.div>;
}

export function SportsMosaic({sports}: {sports: Sport[]}) {
  const board = useRef<HTMLDivElement>(null);
  const [columns,setColumns] = useState(2);
  useLayoutEffect(() => {
    const node = board.current!;
    const measure = () => setColumns(node.clientWidth < 660 ? 1 : node.clientWidth < 1070 ? 2 : 3);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const rows = [];
  for (let i = 0; i < sports.length;) {
    const size = columns === 3 && sports.length - i === 4 ? 2 : columns;
    rows.push(sports.slice(i,i+size));
    i += size;
  }
  return <div className="sports-mosaic" ref={board}>
    {rows.map((group,row) => <MosaicRow key={group.map(s => s.id).join('-')} sports={group} row={row}/>)}
  </div>;
}
