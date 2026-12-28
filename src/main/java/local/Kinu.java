package local;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;
import jakarta.servlet.http.*;
import java.util.*;
import java.io.*;
import com.fasterxml.jackson.databind.*;

@SpringBootApplication @RestController
public class Kinu {
 public static void main(String[] args){SpringApplication.run(Kinu.class,args);}
 final JdbcTemplate db;
 final ObjectMapper json;
 Kinu(JdbcTemplate db,ObjectMapper json){this.db=db;this.json=json;}
 @ModelAttribute void guard(HttpServletRequest r,HttpServletResponse res){
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(!"127.0.0.1:8174".equals(r.getHeader("Host")) ||
    (!r.getMethod().equals("GET") && !"1".equals(r.getHeader("X-Kinu"))) ||
    (!r.getRequestURI().equals("/login") && r.getSession().getAttribute("owner")==null))
     throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
 }
 @PostMapping("/login") void login(@RequestBody Map<String,String> body,HttpServletRequest r){
  if(!Objects.requireNonNull(System.getenv("OWNER_KEY")).equals(body.get("key")))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
  r.getSession().setAttribute("owner",true);r.changeSessionId();
 }
 @PostMapping("/logout") void logout(HttpSession s){s.invalidate();}
 @GetMapping("/closet") Object list(){
  return Map.of("profile",db.queryForList("select info from profile",String.class),
   "items",db.queryForList("select id,info from garment order by added desc"));
 }
 @PostMapping("/profile") void profile(@RequestBody JsonNode p){
  db.update("insert into profile values(1,?) on conflict(id) do update set info=excluded.info",p.toString());
 }
 @PostMapping("/save") void save(@RequestParam String info,@RequestParam(required=false) UUID id,
   @RequestParam(required=false) MultipartFile original,@RequestParam(required=false) MultipartFile preview)throws IOException{
  if(json.readTree(info).path("name").asText().isBlank())throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
  if(original!=null && preview!=null){
   String mime=Set.of("image/jpeg","image/webp","image/png","image/heic","image/heif").contains(original.getContentType())?original.getContentType():"application/octet-stream";
   db.update("insert into garment(id,info,original,preview,mime) values(?,?,?,?,?) on conflict(id) do update set info=excluded.info,original=excluded.original,preview=excluded.preview,mime=excluded.mime",id==null?UUID.randomUUID():id,info,original.getBytes(),preview.getBytes(),mime);
  }else if(id!=null)db.update("update garment set info=? where id=?",info,id);
  else throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
 }
 @GetMapping("/photo/{id}") ResponseEntity<byte[]> photo(@PathVariable UUID id,@RequestParam(defaultValue="false") boolean raw){
  var row=db.queryForMap("select mime,"+(raw?"original":"preview")+" as photo from garment where id=?",id);
  return ResponseEntity.ok().header("Content-Disposition",raw?"attachment":"inline").contentType(MediaType.parseMediaType(raw?(String)row.get("mime"):"image/jpeg")).body((byte[])row.get("photo"));
 }
 @DeleteMapping("/item/{id}")void remove(@PathVariable UUID id){db.update("delete from garment where id=?",id);}
}
